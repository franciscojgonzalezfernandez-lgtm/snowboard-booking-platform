import type Stripe from "stripe";
import { BookingStatus, CreditStatus, type PrismaClient } from "@prisma/client";

export type WebhookOutcome =
  | { status: 200; body: { ok: true; duplicate?: true } }
  | { status: 400; body: { error: string } }
  | { status: 500; body: { error: string } };

/**
 * Narrowed slices of the SDK + Prisma client so this module stays
 * unit-testable without conjuring a full `Stripe` or `PrismaClient` mock.
 */
export type StripeWebhookVerifier = {
  webhooks: {
    constructEvent: Stripe["webhooks"]["constructEvent"];
  };
};

/**
 * F-161: how long an unprocessed `WebhookEvent` row counts as "another delivery
 * is working on it". Past this, the row is treated as left behind by a crashed
 * invocation and may be reclaimed. Must exceed the function's max duration
 * (Vercel default 300 s) so a slow-but-alive handler is never processed twice.
 */
export const WEBHOOK_STALE_CLAIM_MS = 10 * 60 * 1000;

/** Writes that must land together (booking status + its credits), F-161. */
export type WebhookTx = {
  booking: Pick<PrismaClient["booking"], "update">;
  accountCredit: Pick<PrismaClient["accountCredit"], "updateMany">;
};

export type WebhookEventStore = {
  webhookEvent: Pick<
    PrismaClient["webhookEvent"],
    "createMany" | "findUnique" | "update" | "updateMany" | "deleteMany"
  >;
  booking: Pick<PrismaClient["booking"], "findUnique" | "update">;
  /** F-060: credits locked at draft time settle/unlock based on payment fate. */
  accountCredit: Pick<PrismaClient["accountCredit"], "updateMany">;
  /** Method syntax on purpose: lets the real PrismaClient satisfy this slice. */
  $transaction<T>(fn: (tx: WebhookTx) => Promise<T>): Promise<T>;
};

export type DispatchBookingConfirmedEmail = (
  bookingId: string,
) => Promise<void>;

export type HandleWebhookOptions = {
  rawBody: string;
  signature: string | null;
  secret: string | undefined;
  stripe: StripeWebhookVerifier;
  prisma: WebhookEventStore;
  /** Optional Sentry-shaped sink for observability; tests pass a stub. */
  onError?: (err: unknown, ctx: Record<string, unknown>) => void;
  /**
   * Email dispatcher invoked after a booking moves to CONFIRMED. Defaults to
   * a no-op so F-044 can land before F-045 wires the real Resend pipeline.
   * Failures here are logged via `onError` and do NOT roll back the booking
   * status (the row is already CONFIRMED; admin can resend manually).
   */
  dispatchBookingConfirmedEmail?: DispatchBookingConfirmedEmail;
  /**
   * F-075: push the freshly-CONFIRMED booking into the instructor's Google
   * Calendar (best-effort). Defaults to a no-op so the webhook works without a
   * connected calendar. Failures are logged via `onError` and never roll back
   * the booking — the event is reconcilable later.
   */
  syncCalendarOnConfirm?: (bookingId: string) => Promise<void>;
  /** Reference clock for the stale-claim window; tests inject a fixed Date. */
  now?: Date;
};

/**
 * Pure-ish handler for an inbound Stripe webhook. Extracted from the route
 * file so it's unit-testable with mock Stripe + Prisma.
 *
 * Contract:
 *   1. Reject if secret is missing (500 — wiring bug, not Stripe's fault).
 *   2. Reject if signature header is missing (400).
 *   3. Verify signature via Stripe SDK; reject if invalid (400).
 *   4. Claim the event (F-161, see `claimEvent`): only a row with
 *      `processedAt` set is a true duplicate (200 + duplicate flag). A
 *      recent unprocessed row means another delivery is mid-flight → 500 so
 *      Stripe retries later; a stale one is reclaimed and reprocessed.
 *   5. Route the event to a per-type handler (F-044). Mark `processedAt`
 *      after the handler completes. If the handler throws, release the claim
 *      (delete the unprocessed row) and return 500, so Stripe's retry
 *      reprocesses the event instead of hitting the duplicate gate.
 */
export async function handleStripeWebhook(
  opts: HandleWebhookOptions,
): Promise<WebhookOutcome> {
  if (!opts.secret) {
    opts.onError?.(new Error("missing_webhook_secret"), {
      stage: "config_check",
    });
    return {
      status: 500,
      body: { error: "Webhook not configured" },
    };
  }

  if (!opts.signature) {
    return {
      status: 400,
      body: { error: "Missing stripe-signature header" },
    };
  }

  let event: Stripe.Event;
  try {
    event = opts.stripe.webhooks.constructEvent(
      opts.rawBody,
      opts.signature,
      opts.secret,
    );
  } catch (err) {
    opts.onError?.(err, { stage: "signature_verification" });
    return {
      status: 400,
      body: { error: "Invalid signature" },
    };
  }

  const claim = await claimEvent(event, opts, opts.now ?? new Date());
  if (claim === "processed") {
    return { status: 200, body: { ok: true, duplicate: true } };
  }
  if (claim === "in_flight") {
    return { status: 500, body: { error: "Event is being processed; retry later" } };
  }

  const dispatch =
    opts.dispatchBookingConfirmedEmail ??
    (async () => {
      /* no-op until F-045 */
    });

  try {
    await routeEvent(event, opts, dispatch);
  } catch (err) {
    opts.onError?.(err, {
      stage: "route_event",
      eventId: event.id,
      eventType: event.type,
    });
    // F-161: release the claim so Stripe's retry reprocesses the event. Keyed
    // on `processedAt: null` so a finished row is never deleted. If the release
    // itself fails, the stale-claim window in `claimEvent` recovers the event.
    try {
      await opts.prisma.webhookEvent.deleteMany({
        where: { id: event.id, processedAt: null },
      });
    } catch (releaseErr) {
      opts.onError?.(releaseErr, { stage: "release_claim", eventId: event.id });
    }
    return { status: 500, body: { error: "Webhook handler failed" } };
  }

  await opts.prisma.webhookEvent.update({
    where: { id: event.id },
    data: { processedAt: new Date() },
  });

  return { status: 200, body: { ok: true } };
}

type ClaimResult = "claimed" | "processed" | "in_flight";

/**
 * F-161: take ownership of an event before processing it.
 *
 * The `WebhookEvent` insert is the lock: exactly one concurrent delivery
 * inserts the row. When the row already exists:
 *   - `processedAt` set        → a previous delivery finished: duplicate.
 *   - unprocessed, recent      → another delivery is mid-flight: let Stripe
 *                                retry later rather than ack and lose it.
 *   - unprocessed, stale       → its invocation crashed before finishing or
 *                                releasing; reclaim it atomically by bumping
 *                                `receivedAt` (the guard means one winner).
 */
async function claimEvent(
  event: Stripe.Event,
  opts: HandleWebhookOptions,
  now: Date,
): Promise<ClaimResult> {
  const insert = () =>
    opts.prisma.webhookEvent.createMany({
      data: [{ id: event.id, source: "stripe", type: event.type }],
      skipDuplicates: true,
    });

  if ((await insert()).count === 1) return "claimed";

  const row = await opts.prisma.webhookEvent.findUnique({
    where: { id: event.id },
    select: { processedAt: true },
  });
  if (!row) {
    // Released by a failed delivery between our insert and read: try once more.
    return (await insert()).count === 1 ? "claimed" : "in_flight";
  }
  if (row.processedAt) return "processed";

  const taken = await opts.prisma.webhookEvent.updateMany({
    where: {
      id: event.id,
      processedAt: null,
      receivedAt: { lt: new Date(now.getTime() - WEBHOOK_STALE_CLAIM_MS) },
    },
    data: { receivedAt: now },
  });
  return taken.count === 1 ? "claimed" : "in_flight";
}

async function routeEvent(
  event: Stripe.Event,
  opts: HandleWebhookOptions,
  dispatch: DispatchBookingConfirmedEmail,
): Promise<void> {
  switch (event.type) {
    case "payment_intent.succeeded":
      await onPaymentIntentSucceeded(
        event.data.object as Stripe.PaymentIntent,
        opts,
        dispatch,
      );
      return;
    case "payment_intent.payment_failed":
      await onPaymentIntentFailed(
        event.data.object as Stripe.PaymentIntent,
        opts,
      );
      return;
    case "payment_intent.canceled":
      await onPaymentIntentCanceled(
        event.data.object as Stripe.PaymentIntent,
        opts,
      );
      return;
    case "charge.refunded":
      await onChargeRefunded(event.data.object as Stripe.Charge, opts);
      return;
    case "charge.dispute.created":
      onDisputeCreated(event.data.object as Stripe.Dispute, opts);
      return;
    default:
      // Unhandled event types: ack + move on. Anything unexpected surfaces
      // via Sentry aggregated dashboards if we configured them per-type.
      return;
  }
}

async function lookupBookingByPaymentIntent(
  paymentIntentId: string | null | undefined,
  opts: HandleWebhookOptions,
  stage: string,
): Promise<{ id: string; status: BookingStatus } | null> {
  if (!paymentIntentId) {
    opts.onError?.(new Error("missing_payment_intent_id"), { stage });
    return null;
  }
  const row = await opts.prisma.booking.findUnique({
    where: { stripePaymentIntentId: paymentIntentId },
    select: { id: true, status: true },
  });
  if (!row) {
    opts.onError?.(new Error("booking_not_found"), {
      stage,
      paymentIntentId,
    });
    return null;
  }
  return row;
}

async function onPaymentIntentSucceeded(
  pi: Stripe.PaymentIntent,
  opts: HandleWebhookOptions,
  dispatch: DispatchBookingConfirmedEmail,
): Promise<void> {
  const booking = await lookupBookingByPaymentIntent(
    pi.id,
    opts,
    "payment_intent.succeeded",
  );
  if (!booking) return;

  // Only PENDING_PAYMENT transitions to CONFIRMED. If the row is already
  // CONFIRMED (Stripe retried after we processed an earlier delivery), the
  // dedupe table should have caught it; this guard covers the edge where the
  // event id is new but the booking already flipped via another path.
  if (booking.status !== BookingStatus.PENDING_PAYMENT) {
    return;
  }

  // F-161: status flip + credit settlement commit together. Split, a failure
  // on the credit write left the booking CONFIRMED with credits LOCKED, and a
  // retry exited at the status guard above without ever settling them.
  await opts.prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: booking.id },
      data: {
        status: BookingStatus.CONFIRMED,
        paidAt: new Date(),
      },
    });

    // F-060: settle credits that funded the cash-discounted portion. Keyed on
    // `lockedByBookingId` + `status: LOCKED` so a Stripe retry (or any second
    // pass) is a no-op — the second update matches 0 rows.
    await tx.accountCredit.updateMany({
      where: { lockedByBookingId: booking.id, status: CreditStatus.LOCKED },
      data: {
        status: CreditStatus.USED,
        usedAt: new Date(),
        usedOnBookingId: booking.id,
      },
    });
  });

  try {
    await dispatch(booking.id);
  } catch (err) {
    opts.onError?.(err, {
      stage: "dispatch_booking_confirmed_email",
      bookingId: booking.id,
    });
    // Do NOT rethrow: the row is CONFIRMED, the email is reissuable from the
    // admin panel (Sprint 4). Failing the webhook would make Stripe retry and
    // double-dispatch on the next delivery.
  }

  // F-075: mirror the confirmed booking into the instructor's Google Calendar.
  // Best-effort, same contract as the email: a Google failure never fails the
  // webhook (the row is CONFIRMED; the event is reconcilable). The sync helper
  // itself is idempotent on Stripe retries via the persisted googleEventId.
  try {
    await opts.syncCalendarOnConfirm?.(booking.id);
  } catch (err) {
    opts.onError?.(err, { stage: "gcal_insert", bookingId: booking.id });
  }
}

async function onPaymentIntentFailed(
  pi: Stripe.PaymentIntent,
  opts: HandleWebhookOptions,
): Promise<void> {
  const booking = await lookupBookingByPaymentIntent(
    pi.id,
    opts,
    "payment_intent.payment_failed",
  );
  if (!booking) return;

  await opts.prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: booking.id },
      data: {
        status: BookingStatus.PAYMENT_FAILED,
        failureReason:
          pi.last_payment_error?.message ?? pi.last_payment_error?.code ?? null,
      },
    });
    await releaseLockedCredits(booking.id, tx);
  });
}

async function onPaymentIntentCanceled(
  pi: Stripe.PaymentIntent,
  opts: HandleWebhookOptions,
): Promise<void> {
  const booking = await lookupBookingByPaymentIntent(
    pi.id,
    opts,
    "payment_intent.canceled",
  );
  if (!booking) return;

  await opts.prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: booking.id },
      data: { status: BookingStatus.CANCELLED_BY_SYSTEM },
    });
    await releaseLockedCredits(booking.id, tx);
  });
}

/**
 * F-060: return any credits locked by a draft to ACTIVE when its payment does
 * not complete (failed / canceled / expired). Keyed on `status: LOCKED` so it
 * is idempotent and never disturbs credits already settled as USED.
 */
async function releaseLockedCredits(
  bookingId: string,
  tx: WebhookTx,
): Promise<void> {
  await tx.accountCredit.updateMany({
    where: { lockedByBookingId: bookingId, status: CreditStatus.LOCKED },
    data: { status: CreditStatus.ACTIVE, lockedByBookingId: null },
  });
}

async function onChargeRefunded(
  charge: Stripe.Charge,
  opts: HandleWebhookOptions,
): Promise<void> {
  const piId =
    typeof charge.payment_intent === "string"
      ? charge.payment_intent
      : (charge.payment_intent?.id ?? null);

  const booking = await lookupBookingByPaymentIntent(
    piId,
    opts,
    "charge.refunded",
  );
  if (!booking) return;

  await opts.prisma.booking.update({
    where: { id: booking.id },
    data: {
      status: BookingStatus.REFUNDED,
      refundedAt: new Date(),
      refundAmountCents: charge.amount_refunded,
    },
  });
}

function onDisputeCreated(
  dispute: Stripe.Dispute,
  opts: HandleWebhookOptions,
): void {
  // Disputes do not auto-mutate the booking. The owner reviews the case in the
  // Stripe dashboard and decides whether to refund or contest. Sprint 4 admin
  // panel will surface disputes via the same alert sink.
  opts.onError?.(new Error("charge.dispute.created"), {
    stage: "charge.dispute.created",
    severity: "alert",
    disputeId: dispute.id,
    paymentIntentId:
      typeof dispute.payment_intent === "string"
        ? dispute.payment_intent
        : (dispute.payment_intent?.id ?? null),
    amount: dispute.amount,
    reason: dispute.reason,
  });
}
