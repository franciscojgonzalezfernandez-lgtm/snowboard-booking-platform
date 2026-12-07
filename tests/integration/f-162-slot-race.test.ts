// @vitest-environment node
//
// F-162 integration test: two booking drafts for the SAME slot fired in
// parallel against a real Postgres must produce exactly one booking. This is
// the only test that exercises the `Booking_instructor_slot_no_overlap`
// exclusion constraint itself (unit tests mock the error shape).
//
// Opt-in, because it writes to a real database. Run against the shared Neon
// dev branch (NEVER prod):
//
//   set -a && source .env.local && set +a && RUN_DB_TESTS=1 npx vitest run tests/integration
//
// It seeds its own throwaway instructor (+ user), two verified bookers and an
// AVAILABLE block inside the active season, and deletes all of it afterwards.
// Stripe is mocked; no PaymentIntent leaves the process.

import { randomUUID } from "node:crypto";

import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

import {
  createBookingDraftWith,
  type CreateDraftDeps,
} from "@/lib/booking/create-draft";
import type { CreateBookingDraftInput } from "@/lib/schemas/booking-draft";

const RUN = process.env.RUN_DB_TESTS === "1" && !!process.env.DATABASE_URL;

describe.runIf(RUN)("F-162 slot double-booking race (real DB)", () => {
  const prisma = new PrismaClient();
  const tag = `f162-${randomUUID().slice(0, 8)}`;
  const userIds: string[] = [];
  let instructorId = "";
  let bookerA = "";
  let bookerB = "";
  let date = "";
  let time = "";

  const stripe = {
    paymentIntents: {
      create: async (args: { amount: number }) => ({
        id: `pi_${tag}_${randomUUID().slice(0, 8)}`,
        client_secret: `secret_${tag}`,
        amount: args.amount,
      }),
      retrieve: async () => {
        throw new Error("not expected: no reuse in this test");
      },
    },
  } as unknown as CreateDraftDeps["stripe"];

  const depsFor = (bookerId: string): CreateDraftDeps => ({
    session: { user: { id: bookerId, emailVerified: true } },
    prisma,
    stripe,
  });

  const input = (): CreateBookingDraftInput => ({
    date,
    time,
    duration: "TWO_HOURS",
    instructorId,
    language: "en",
    bookerName: "Race Tester",
    bookerPhone: "+41791234567",
    attendees: [{ name: "Race Tester", age: 30, level: "BEGINNER" }],
    notes: "",
    acceptedTerms: true,
  });

  beforeAll(async () => {
    const season = await prisma.season.findFirst({ where: { active: true } });
    if (!season) throw new Error("dev DB has no active season");
    // A day well past the 24h-advance rule, inside the season.
    const day = new Date(
      Math.max(Date.now() + 7 * 86_400_000, season.startDate.getTime()),
    );
    day.setUTCHours(0, 0, 0, 0);
    if (day > season.endDate) throw new Error("active season already ended");
    date = day.toISOString().slice(0, 10);
    time = season.anchorTimes[0]!;

    const mkUser = async (role: string) => {
      const u = await prisma.user.create({
        data: {
          email: `${tag}-${role}@example.test`,
          name: `${tag} ${role}`,
          emailVerified: true,
        },
      });
      userIds.push(u.id);
      return u.id;
    };
    const instrUser = await mkUser("instructor");
    bookerA = await mkUser("a");
    bookerB = await mkUser("b");
    const instructor = await prisma.instructor.create({
      data: { userId: instrUser, languages: ["en", "de", "es"], active: true },
    });
    instructorId = instructor.id;
    await prisma.availabilityBlock.create({
      data: {
        instructorId,
        startDateTime: day,
        endDateTime: new Date(day.getTime() + 86_400_000),
        kind: "AVAILABLE",
      },
    });
  });

  afterAll(async () => {
    if (instructorId) {
      await prisma.booking.deleteMany({ where: { instructorId } });
      await prisma.instructor.deleteMany({ where: { id: instructorId } });
    }
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
  });

  // Engine client whose booking snapshot is always empty: forces the race
  // window open, as for two requests that both read availability before either
  // wrote. Everything else (season, instructor, blocks) is read for real.
  const blindEngine = new Proxy(prisma, {
    get(target, prop, receiver) {
      if (prop === "booking") return { findMany: async () => [] };
      return Reflect.get(target, prop, receiver);
    },
  });

  const liveBookings = () =>
    prisma.booking.findMany({
      where: { instructorId, status: { in: ["PENDING_PAYMENT", "CONFIRMED"] } },
      select: { id: true, bookerId: true },
    });

  test("two parallel drafts for one slot → exactly one succeeds, the other gets SLOT_TAKEN", async () => {
    const results = await Promise.all([
      createBookingDraftWith(depsFor(bookerA), prisma, input()),
      createBookingDraftWith(depsFor(bookerB), prisma, input()),
    ]);

    const ok = results.filter((r) => r.ok);
    const failed = results.filter((r) => !r.ok);
    expect(ok).toHaveLength(1);
    expect(failed).toEqual([{ ok: false, error: "SLOT_TAKEN" }]);
    expect(await liveBookings()).toHaveLength(1);

    await prisma.booking.deleteMany({ where: { instructorId } });
  });

  test("the DB constraint alone decides when both drafts pass the availability pre-check", async () => {
    // Without the exclusion constraint both inserts would commit.
    const results = await Promise.all([
      createBookingDraftWith(depsFor(bookerA), blindEngine, input()),
      createBookingDraftWith(depsFor(bookerB), blindEngine, input()),
    ]);

    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok)).toEqual([
      { ok: false, error: "SLOT_TAKEN" },
    ]);
    expect(await liveBookings()).toHaveLength(1);

    await prisma.booking.deleteMany({ where: { instructorId } });
  });

  test("a partially overlapping slot (different anchor) is also refused; back-to-back is allowed", async () => {
    const [h, m] = time.split(":").map(Number) as [number, number];
    const at = (addH: number) =>
      `${String(h + addH).padStart(2, "0")}:${String(m).padStart(2, "0")}`;

    // 2h lesson at T.
    const first = await createBookingDraftWith(depsFor(bookerA), blindEngine, input());
    expect(first.ok).toBe(true);
    // 1h lesson at T+1h overlaps the second hour → refused.
    const overlap = await createBookingDraftWith(depsFor(bookerB), blindEngine, {
      ...input(),
      time: at(1),
      duration: "ONE_HOUR",
    });
    expect(overlap).toEqual({ ok: false, error: "SLOT_TAKEN" });
    // 1h lesson at T+2h starts exactly when the first ends → allowed ([) range).
    const backToBack = await createBookingDraftWith(depsFor(bookerB), blindEngine, {
      ...input(),
      time: at(2),
      duration: "ONE_HOUR",
    });
    expect(backToBack.ok).toBe(true);

    await prisma.booking.deleteMany({ where: { instructorId } });
  });
});
