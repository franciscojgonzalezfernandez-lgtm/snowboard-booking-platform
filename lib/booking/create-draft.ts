import { randomUUID } from "crypto";

import { BookingSource, BookingStatus, CreditReason, CreditStatus } from "@prisma/client";
import type Stripe from "stripe";

import type { Attribution } from "@/lib/attribution/types";

import { durationMinutes } from "@/lib/booking-engine/duration";
import { instructorAvailableAt } from "@/lib/booking-engine/availability";
import { loadEngineContext } from "@/lib/booking-engine/load-context";
import { setUtcTime, startOfUtcDay } from "@/lib/booking-engine/time";
import {
  getPromoLabel,
  PriceConfigurationError,
  resolvePriceCents,
} from "@/lib/pricing/get-price";
import { resolveDiscountWith } from "@/lib/booking/discount";
import { isSlotOverlapViolation } from "@/lib/booking/slot-overlap";
import {
  createBookingDraftSchema,
  type CreateBookingDraftInput,
  type CreateBookingDraftResult,
} from "@/lib/schemas/booking-draft";
import type { AttendeeInput } from "@/lib/schemas/attendee";
import type { Db } from "@/lib/db";

const IDEMPOTENCY_WINDOW_MS = 15 * 60 * 1000;
const ICS_DOMAIN = "rideflumserberg.ch";

// F-122: cap on live PENDING_PAYMENT drafts a single booker may hold at once.
// A hold locks a slot before any payment, so an actor who verifies once could
// otherwise loop createBookingDraft to lock the whole calendar. Two lets a
// booker legitimately compare/hold a second slot while deciding, and no more.
const MAX_CONCURRENT_HOLDS = 2;

export type CreateDraftDeps = {
  /**
   * Pre-resolved session from the framework; null if anonymous. `emailVerified`
   * gates the slot hold (F-122): a session whose email is not verified is
   * refused before any booking row or PaymentIntent is created.
   */
  session: { user: { id: string; emailVerified: boolean } } | null;
  prisma: Db;
  /** Stripe-like surface; mocked in tests, real Stripe SDK in production. */
  stripe: StripeSurface;
  /** Reference clock — tests inject a fixed Date, production passes new Date(). */
  now?: Date;
  /**
   * F-156: marketing attribution resolved from the first-touch `ride_attr`
   * cookie by the caller (the Server Action reads the cookie; the lib stays
   * request-agnostic). Snapshotted once onto the Booking here and never changed
   * afterwards. `null`/absent → the booking records channel DIRECT.
   */
  attribution?: Attribution | null;
  /** Override the ICS UID generator so test snapshots stay stable. */
  newIcsUid?: () => string;
  /**
   * F-060 zero-charge path: a booking fully covered by credits is created
   * CONFIRMED here (no PaymentIntent, so the Stripe webhook never fires), so
   * the confirmation email + .ics must be dispatched from this action instead.
   * Defaults to a no-op; the real wrapper injects `sendBookingConfirmedEmail`.
   * Failures are swallowed (booking is already CONFIRMED) — wrap with Sentry in
   * the caller.
   */
  dispatchBookingConfirmedEmail?: (bookingId: string) => Promise<void>;
  /**
   * F-075 zero-charge path: mirror the freshly-CONFIRMED booking into the
   * instructor's Google Calendar. A fully-credit-covered booking has no
   * PaymentIntent, so the Stripe webhook — which carries the calendar sync on
   * the paid path — never fires; do it here instead, exactly like the email
   * above. Defaults to a no-op; the real wrapper injects the calendar insert.
   * Best-effort: failures are swallowed (booking is already CONFIRMED).
   */
  syncCalendarOnConfirm?: (bookingId: string) => Promise<void>;
};

/** A credit row as loaded for redemption selection. `reason` + `sourceBookingId`
 * travel along so a partially-consumed credit can re-issue its remainder with the
 * original's provenance (F-060 partial-use). */
type CreditRow = {
  id: string;
  amountCents: number;
  expiresAt: Date;
  reason: CreditReason;
  sourceBookingId: string;
};

type StripeSurface = {
  paymentIntents: {
    create(
      params: Stripe.PaymentIntentCreateParams,
      options?: Stripe.RequestOptions,
    ): Promise<Pick<Stripe.PaymentIntent, "id" | "client_secret">>;
    retrieve(
      id: string,
    ): Promise<
      Pick<Stripe.PaymentIntent, "id" | "client_secret" | "amount" | "metadata">
    >;
  };
};

function dateOnly(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

function approximateBirthDate(age: number, now: Date): Date {
  const d = new Date(
    Date.UTC(now.getUTCFullYear() - age, now.getUTCMonth(), now.getUTCDate()),
  );
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function buildAttendeeRows(
  attendees: AttendeeInput[],
  bookerName: string,
  now: Date,
): Array<{
  name: string;
  birthDate: Date;
  level: AttendeeInput["level"];
  isBooker: boolean;
}> {
  const normalisedBooker = bookerName.trim().toLowerCase();
  let bookerAssigned = false;
  return attendees.map((a) => {
    const matchesBooker =
      !bookerAssigned && a.name.trim().toLowerCase() === normalisedBooker;
    if (matchesBooker) bookerAssigned = true;
    return {
      name: a.name.trim(),
      birthDate: approximateBirthDate(a.age, now),
      level: a.level,
      isBooker: matchesBooker,
    };
  });
}

/** Raised inside the draft transaction when a guarded credit lock/use write
 * matches fewer rows than expected — a concurrent draft grabbed one of the
 * selected credits between the read and the write. Rolls back the booking. */
class CreditConflictError extends Error {
  constructor() {
    super("CREDIT_NOT_APPLICABLE");
    this.name = "CreditConflictError";
  }
}

/** The credit that straddles the coverage threshold: only `appliedCents` of it
 * funds this lesson; `remnantCents` is re-issued as a fresh credit so no value
 * is lost. Carries the parent's `expiresAt` + provenance for the remnant row. */
type PartialCredit = {
  id: string;
  appliedCents: number;
  remnantCents: number;
  expiresAt: Date;
  reason: CreditReason;
  sourceBookingId: string;
};

type CreditSelection = {
  /** Credits whose full amount funds the lesson (consumed outright). */
  fullyConsumedIds: string[];
  /** The single credit split across the threshold, or null if none crosses. */
  partial: PartialCredit | null;
  /** Total credit value applied to the lesson — capped at `totalPriceCents`. */
  creditsAppliedCents: number;
};

/**
 * Oldest-first selection (F-060 partial-use). Consume credits in expiry-ascending
 * order until the lesson price is covered. A credit whose amount exceeds the
 * remaining balance is split: exactly the remaining balance funds the lesson and
 * the rest becomes a `partial.remnantCents` re-issue (same expiry + provenance).
 * `creditsAppliedCents` therefore never exceeds `totalPriceCents` — there is no
 * overshoot and no lost value. Selected credits past the coverage point are left
 * untouched (ACTIVE).
 */
function selectCreditsToApply(
  credits: CreditRow[],
  totalPriceCents: number,
): CreditSelection {
  const sorted = [...credits].sort(
    (a, b) => a.expiresAt.getTime() - b.expiresAt.getTime(),
  );
  const fullyConsumedIds: string[] = [];
  let partial: PartialCredit | null = null;
  let creditsAppliedCents = 0;
  for (const credit of sorted) {
    const remaining = totalPriceCents - creditsAppliedCents;
    if (remaining <= 0) break;
    if (credit.amountCents <= remaining) {
      fullyConsumedIds.push(credit.id);
      creditsAppliedCents += credit.amountCents;
    } else {
      partial = {
        id: credit.id,
        appliedCents: remaining,
        remnantCents: credit.amountCents - remaining,
        expiresAt: credit.expiresAt,
        reason: credit.reason,
        sourceBookingId: credit.sourceBookingId,
      };
      creditsAppliedCents += remaining;
      break;
    }
  }
  return { fullyConsumedIds, partial, creditsAppliedCents };
}

export async function createBookingDraftWith(
  deps: CreateDraftDeps,
  // The action also takes the raw Prisma client to call loadEngineContext, since
  // loading the engine context requires more shapes than PrismaSurface exposes.
  // Tests can pass any object that satisfies the loader's contract.
  enginePrisma: Parameters<typeof loadEngineContext>[0],
  input: CreateBookingDraftInput,
): Promise<CreateBookingDraftResult> {
  const { session, prisma, stripe } = deps;
  const now = deps.now ?? new Date();
  const newIcsUid = deps.newIcsUid ?? (() => `booking-${randomUUID()}@${ICS_DOMAIN}`);

  if (!session?.user) {
    return { ok: false, error: "UNAUTHORIZED" };
  }

  // F-122 chokepoint: refuse to hold a slot for an unverified account. This
  // runs before the availability re-check, the transaction that writes the
  // PENDING_PAYMENT row, and the PaymentIntent — the hold precedes payment, so
  // this is the earliest point that stops the inventory-DoS vector. It is
  // defense-in-depth behind `emailAndPassword.requireEmailVerification`: even if
  // some path leaves an unverified session, the hold is denied here. Google and
  // magic-link sessions carry `emailVerified: true`, so they pass untouched.
  if (session.user.emailVerified !== true) {
    return { ok: false, error: "EMAIL_NOT_VERIFIED" };
  }

  const parsed = createBookingDraftSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "INVALID_INPUT", issues: parsed.error.issues };
  }
  const data = parsed.data;

  const dayUtc = startOfUtcDay(dateOnly(data.date));
  const startDateTime = setUtcTime(dayUtc, data.time);
  const endDateTime = new Date(
    startDateTime.getTime() + durationMinutes(data.duration) * 60_000,
  );

  // Idempotent-resubmit guard — runs BEFORE the availability re-check on
  // purpose. A resubmit of the same slot (the client lost the draft on a
  // remount, a double-click, a back-nav to Step 4) finds the booker's own
  // in-flight PENDING_PAYMENT booking, which now "occupies" the slot. Checking
  // availability first would (correctly, from the engine's view) report the
  // slot taken and return SLOT_TAKEN against the booker's *own* draft, dead-
  // ending them on the calendar. Instead reuse the existing PaymentIntent
  // (charge + locked credits already encoded) so the Payment Element re-mounts.
  const existing = await prisma.booking.findFirst({
    where: {
      bookerId: session.user.id,
      instructorId: data.instructorId,
      date: dayUtc,
      anchorTime: data.time,
      status: BookingStatus.PENDING_PAYMENT,
      createdAt: { gt: new Date(now.getTime() - IDEMPOTENCY_WINDOW_MS) },
      stripePaymentIntentId: { not: null },
    },
    select: {
      id: true,
      stripePaymentIntentId: true,
      totalPriceCents: true,
      originalPriceCents: true,
      promoLabel: true,
      // F-155: the promo snapshot persisted on the first submit — reused as-is
      // (changing the promo requires voiding the draft first, like credits).
      discountCents: true,
      discountCode: { select: { code: true } },
    },
  });

  if (existing?.stripePaymentIntentId) {
    const pi = await stripe.paymentIntents.retrieve(
      existing.stripePaymentIntentId,
    );
    if (pi.client_secret) {
      // Reflect the charge + credits locked on the first submit, not the
      // (possibly changed) current selection. Changing credits requires
      // voiding the draft first.
      const reusedCredits = Number(pi.metadata?.creditsAppliedCents ?? 0);
      return {
        ok: true,
        bookingId: existing.id,
        clientSecret: pi.client_secret,
        totalPriceCents: existing.totalPriceCents,
        chargeAmountCents: pi.amount,
        creditsAppliedCents: Number.isFinite(reusedCredits) ? reusedCredits : 0,
        originalPriceCents: existing.originalPriceCents,
        promoLabel: existing.promoLabel,
        discountCents: existing.discountCents ?? 0,
        discountCode: existing.discountCode?.code ?? null,
        reused: true,
      };
    }
  }

  const ctx = await loadEngineContext(enginePrisma, {
    from: dayUtc,
    to: dayUtc,
    now,
  });
  if (!ctx.season) return { ok: false, error: "NO_ACTIVE_SEASON" };
  const instructor = ctx.instructors.find((i) => i.id === data.instructorId);
  if (!instructor) return { ok: false, error: "SLOT_TAKEN" };
  const available = instructorAvailableAt(ctx, {
    instructor,
    date: dayUtc,
    anchorTime: data.time,
    duration: data.duration,
  });
  // Fast path only: this read runs outside the transaction, so it cannot stop
  // two concurrent drafts for the same slot. The DB exclusion constraint
  // `Booking_instructor_slot_no_overlap` (F-162) is the real guard — see the
  // catch around `$transaction` below.
  if (!available) return { ok: false, error: "SLOT_TAKEN" };

  // F-122 damage cap: bound how many slots one booker can hold unpaid at once.
  // Runs after the idempotent-resubmit reuse above (a resubmit of an existing
  // slot returns there and never reaches this count), so it only fires for a
  // genuinely new hold. Only holds inside the expiry window count — a draft
  // older than the window is already dead inventory (the expire-pending cron
  // will flip it), so it must not permanently consume a booker's quota.
  const liveHolds = await prisma.booking.count({
    where: {
      bookerId: session.user.id,
      status: BookingStatus.PENDING_PAYMENT,
      createdAt: { gt: new Date(now.getTime() - IDEMPOTENCY_WINDOW_MS) },
    },
  });
  if (liveHolds >= MAX_CONCURRENT_HOLDS) {
    return { ok: false, error: "TOO_MANY_HOLDS" };
  }

  const seasonRow = await prisma.season.findFirst({
    where: { active: true },
    select: {
      id: true,
      priceCentsByDuration: true,
      promoPriceCentsByDuration: true,
      promoLabelByDuration: true,
    },
  });
  if (!seasonRow) return { ok: false, error: "NO_ACTIVE_SEASON" };

  // F-141: charge the EFFECTIVE (promo-aware) price and snapshot the promo so
  // post-purchase surfaces render the strikethrough without re-reading the
  // season (immune to later promo edits). `promoLabel` is resolved in the
  // booker's own language.
  let totalPriceCents: number;
  let originalPriceCents: number | null;
  let promoLabelSnapshot: string | null;
  try {
    const resolved = resolvePriceCents(seasonRow, data.duration);
    totalPriceCents = resolved.cents;
    originalPriceCents = resolved.isPromo ? resolved.originalCents : null;
    promoLabelSnapshot = resolved.isPromo
      ? getPromoLabel(seasonRow, data.duration, data.language)
      : null;
  } catch (err) {
    if (err instanceof PriceConfigurationError) {
      return { ok: false, error: "PRICING_MISSING" };
    }
    throw err;
  }

  // F-155: resolve the promo code (if any) against the EFFECTIVE price. Runs
  // before credit selection because the charge order is promo THEN credits —
  // credits apply to the post-promo remainder, so they must cap at
  // `afterPromoCents`, not the full lesson price. Resolved outside the
  // transaction (like the credit read below); the booking row persists
  // `discountCodeId` + `discountCents` so resume/webhook bill the right amount
  // and the success surfaces stay correct without re-reading the code.
  let discountCents = 0;
  let discountCodeId: string | null = null;
  let discountCodeApplied: string | null = null;
  if (data.discountCode) {
    const resolved = await resolveDiscountWith(
      { prisma },
      {
        codeInput: data.discountCode,
        userId: session.user.id,
        totalPriceCents,
      },
    );
    if (!resolved.ok) {
      return { ok: false, error: resolved.error };
    }
    discountCents = resolved.discountCents;
    discountCodeId = resolved.code.id;
    discountCodeApplied = resolved.code.code;
  }
  const afterPromoCents = totalPriceCents - discountCents;

  // F-060: resolve which of the chosen credits actually apply (owned, ACTIVE,
  // unexpired) and how much they cover. The guarded write inside the transaction
  // is what protects against concurrent double-spend; this read drives the
  // charge amount + the zero-charge vs normal branch.
  const selectedCreditIds = data.creditIds ?? [];
  let fullyConsumedIds: string[] = [];
  let partialCredit: PartialCredit | null = null;
  let creditsAppliedCents = 0;
  if (selectedCreditIds.length > 0) {
    const credits = await prisma.accountCredit.findMany({
      where: {
        id: { in: selectedCreditIds },
        userId: session.user.id,
        status: CreditStatus.ACTIVE,
        expiresAt: { gt: now },
      },
      select: {
        id: true,
        amountCents: true,
        expiresAt: true,
        reason: true,
        sourceBookingId: true,
      },
    });
    // Any selected credit that is not owned / not ACTIVE / expired drops out of
    // the result set — reject the whole request rather than silently applying a
    // subset the booker did not expect.
    if (credits.length !== selectedCreditIds.length) {
      return { ok: false, error: "CREDIT_NOT_APPLICABLE" };
    }
    // F-155: cap credits at the POST-promo amount — credits fund only what the
    // promo did not already take off (charge order: promo then credits).
    ({ fullyConsumedIds, partial: partialCredit, creditsAppliedCents } =
      selectCreditsToApply(credits, afterPromoCents));
  }

  // `creditsAppliedCents` is capped at the post-promo price by the selection, so
  // the charge is never negative. A credit only splits when it covers the
  // (post-promo) lesson in full, so `partialCredit != null` always implies the
  // zero-charge branch below. A promo alone (no credits) can also drive the
  // charge to 0 (e.g. a 100%-off code).
  const chargeAmountCents = Math.max(0, afterPromoCents - creditsAppliedCents);
  const isZeroCharge =
    chargeAmountCents === 0 && (creditsAppliedCents > 0 || discountCents > 0);

  const attendeeRows = buildAttendeeRows(data.attendees, data.bookerName, now);
  const icsUid = newIcsUid();
  const notes = data.notes ? data.notes : null;

  let booking: { id: string };
  try {
    booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          bookerId: session.user.id,
          instructorId: data.instructorId,
          date: dayUtc,
          anchorTime: data.time,
          duration: data.duration,
          language: data.language,
          // F-140: snapshot the phone the booker gave for THIS booking (E.164,
          // already normalised by the draft schema) so the ops/instructor email
          // shows exactly what they entered — not their profile User.phone, which
          // may differ or have been set on an earlier booking.
          bookerPhone: data.bookerPhone,
          status: isZeroCharge
            ? BookingStatus.CONFIRMED
            : BookingStatus.PENDING_PAYMENT,
          totalPriceCents,
          // F-141: promo snapshot (null when no promo applied).
          originalPriceCents,
          promoLabel: promoLabelSnapshot,
          // F-155: promo-code snapshot (null/0 when none applied). Persisted so
          // resume-payment bills `chargeAmountCents` without re-reading the code,
          // and so the amount is immune to a later admin edit of the code.
          discountCodeId,
          discountCents,
          // F-084: persist the net charge + applied credits so the
          // resume-payment flow bills the right amount without re-reading the
          // Stripe PaymentIntent. `chargeAmountCents` is the Stripe charge (0 on
          // the zero-charge path); for a no-credit booking it equals
          // totalPriceCents.
          chargeAmountCents,
          creditsAppliedCents,
          icsUid,
          notes,
          // F-156: snapshot the acquisition source once, here. `deps.attribution`
          // was resolved from the first-touch cookie by the action; no signal →
          // DIRECT. Immutable after create — resume/webhook/cancel never touch it.
          attributionChannel: deps.attribution?.channel ?? BookingSource.DIRECT,
          attributionCampaign: deps.attribution?.campaign ?? null,
          utmSource: deps.attribution?.utmSource ?? null,
          utmMedium: deps.attribution?.utmMedium ?? null,
          ...(isZeroCharge ? { paidAt: now } : {}),
        },
        select: { id: true },
      });
      await tx.attendee.createMany({
        data: attendeeRows.map((row) => ({
          bookingId: created.id,
          name: row.name,
          birthDate: row.birthDate,
          level: row.level,
          isBooker: row.isBooker,
        })),
      });

      // F-064(a): silently backfill the booker's phone the first time they book.
      // `data.bookerPhone` is already E.164-normalised by the draft schema. The
      // `phone: null` guard makes this a no-op once a number is on file, so a
      // second booking never overwrites a value the user set in the dashboard —
      // and the atomic predicate avoids a read/write race between concurrent
      // requests. Best-effort: a no-match (P2025) or transient failure must never
      // roll back the booking, so we swallow it inside the transaction callback.
      try {
        await tx.user.update({
          where: { id: session.user.id, phone: null },
          data: { phone: data.bookerPhone },
        });
      } catch {
        // phone already set, or transient write error — leave the profile as-is.
      }

      // F-060 credit consumption. The `status: ACTIVE` + `expiresAt > now` guard
      // is the double-spend lock: if a concurrent draft already moved one of
      // these credits out of ACTIVE, the count mismatches and we roll back.
      // Zero-charge bookings consume credits outright (ACTIVE → USED) since
      // there is no payment to wait on; normal bookings lock them (ACTIVE →
      // LOCKED) until the webhook confirms or fails the payment.
      if (fullyConsumedIds.length > 0) {
        const result = await tx.accountCredit.updateMany({
          where: {
            id: { in: fullyConsumedIds },
            userId: session.user.id,
            status: CreditStatus.ACTIVE,
            expiresAt: { gt: now },
          },
          data: isZeroCharge
            ? {
                status: CreditStatus.USED,
                usedAt: now,
                usedOnBookingId: created.id,
              }
            : {
                status: CreditStatus.LOCKED,
                lockedByBookingId: created.id,
              },
        });
        if (result.count !== fullyConsumedIds.length) {
          throw new CreditConflictError();
        }
      }

      // F-060 partial-use: a credit that exceeds the remaining balance is split.
      // It only ever arises when it covers the lesson in full → zero-charge, so
      // there is no LOCKED intermediate: consume the needed `appliedCents` (the
      // row's amount is rewritten down to what it funded) and re-issue the
      // remainder as a fresh ACTIVE credit sharing the original's expiry +
      // provenance. Rewriting the amount down keeps the ledger conserving: a
      // later cancellation restores exactly `appliedCents`, which plus the
      // remnant equals the original face value (see lib/booking/cancel.ts).
      if (partialCredit) {
        const used = await tx.accountCredit.updateMany({
          where: {
            id: partialCredit.id,
            userId: session.user.id,
            status: CreditStatus.ACTIVE,
            expiresAt: { gt: now },
          },
          data: {
            status: CreditStatus.USED,
            amountCents: partialCredit.appliedCents,
            usedAt: now,
            usedOnBookingId: created.id,
          },
        });
        if (used.count !== 1) {
          throw new CreditConflictError();
        }
        if (partialCredit.remnantCents > 0) {
          await tx.accountCredit.create({
            data: {
              userId: session.user.id,
              amountCents: partialCredit.remnantCents,
              sourceBookingId: partialCredit.sourceBookingId,
              reason: partialCredit.reason,
              status: CreditStatus.ACTIVE,
              expiresAt: partialCredit.expiresAt,
            },
          });
        }
      }

      return created;
    });
  } catch (err) {
    if (err instanceof CreditConflictError) {
      return { ok: false, error: "CREDIT_NOT_APPLICABLE" };
    }
    // F-162: a concurrent draft committed an overlapping booking for this
    // instructor between our availability check and this INSERT. The DB
    // exclusion constraint rejected ours (and rolled back the whole transaction,
    // credit locks included) — same outcome as the pre-check finding it taken.
    if (isSlotOverlapViolation(err)) {
      return { ok: false, error: "SLOT_TAKEN" };
    }
    throw err;
  }

  // Zero-charge: the booking is already CONFIRMED and no PaymentIntent exists,
  // so the Stripe webhook will never fire. Dispatch the confirmation email +
  // .ics here instead. Email failure must not fail the booking.
  if (isZeroCharge) {
    if (deps.dispatchBookingConfirmedEmail) {
      try {
        await deps.dispatchBookingConfirmedEmail(booking.id);
      } catch {
        // booking is CONFIRMED; the email is reissuable from the admin panel.
      }
    }
    // F-075: mirror the confirmed booking into the instructor's Google Calendar.
    // Same best-effort contract as the email — a Google failure never fails the
    // booking; the event is reconcilable later. The paid path does this from the
    // Stripe webhook, which never fires for a zero-charge booking.
    if (deps.syncCalendarOnConfirm) {
      try {
        await deps.syncCalendarOnConfirm(booking.id);
      } catch {
        // booking is CONFIRMED; the calendar event is reconcilable later.
      }
    }
    return {
      ok: true,
      bookingId: booking.id,
      clientSecret: null,
      totalPriceCents,
      chargeAmountCents: 0,
      creditsAppliedCents,
      originalPriceCents,
      promoLabel: promoLabelSnapshot,
      discountCents,
      discountCode: discountCodeApplied,
      reused: false,
    };
  }

  const intent = await stripe.paymentIntents.create(
    {
      amount: chargeAmountCents,
      currency: "chf",
      automatic_payment_methods: { enabled: true, allow_redirects: "always" },
      metadata: {
        bookingId: booking.id,
        bookerId: session.user.id,
        instructorId: data.instructorId,
        startDateTime: startDateTime.toISOString(),
        endDateTime: endDateTime.toISOString(),
        creditsAppliedCents: String(creditsAppliedCents),
        lockedCreditIds: fullyConsumedIds.join(","),
        // F-155: audit trail on the PaymentIntent (not re-read for billing —
        // the booking row's chargeAmountCents is authoritative).
        discountCents: String(discountCents),
        discountCodeId: discountCodeId ?? "",
      },
      description: `Snowboard lesson · ${data.duration} · ${data.date} ${data.time}`,
    },
    { idempotencyKey: `booking-${booking.id}` },
  );

  await prisma.booking.update({
    where: { id: booking.id },
    data: { stripePaymentIntentId: intent.id },
  });

  if (!intent.client_secret) {
    throw new Error("Stripe returned a PaymentIntent without a client_secret");
  }

  return {
    ok: true,
    bookingId: booking.id,
    clientSecret: intent.client_secret,
    totalPriceCents,
    chargeAmountCents,
    creditsAppliedCents,
    originalPriceCents,
    promoLabel: promoLabelSnapshot,
    discountCents,
    discountCode: discountCodeApplied,
    reused: false,
  };
}
