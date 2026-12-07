// F-162: recognise the DB-level double-booking guard.
//
// `Booking_instructor_slot_no_overlap` (migration 20261207120000) is a Postgres
// exclusion constraint: no two bookings of one instructor whose status occupies
// the slot (PENDING_PAYMENT / CONFIRMED / COMPLETED) may overlap in time. The
// application-level availability check in create-draft runs before the
// transaction, so two concurrent drafts can both pass it; the constraint is what
// makes the loser's INSERT fail.
//
// Prisma has no error code for exclusion violations: both the Neon adapter and
// the native engine surface SQLSTATE 23P01 as a `PrismaClientUnknownRequestError`
// whose message carries the SQLSTATE and the constraint name. We match on the
// constraint name (specific to this guard) rather than on `instanceof`, so the
// check works for any Error shape the driver produces.

export const SLOT_OVERLAP_CONSTRAINT = "Booking_instructor_slot_no_overlap";

export function isSlotOverlapViolation(err: unknown): boolean {
  return err instanceof Error && err.message.includes(SLOT_OVERLAP_CONSTRAINT);
}
