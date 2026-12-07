-- F-162: DB-level guard against double-booking one instructor's slot.
--
-- Why raw SQL: Prisma's schema language cannot express an exclusion constraint,
-- an extension, or a function, so this migration is hand-written (authored with
-- `prisma migrate diff` + `prisma db execute` + `prisma migrate resolve`, see
-- docs/FEATURES.md F-162). Prisma ignores all three when diffing, so future
-- `migrate diff` runs do not try to drop them.
--
-- Why: lib/booking/create-draft.ts checks availability in application code and
-- only then opens its `$transaction`. Two concurrent drafts for the same slot
-- could both pass the check and both commit (and both pay). This constraint
-- makes Postgres refuse the second insert; create-draft maps the violation
-- (SQLSTATE 23P01) to the existing `SLOT_TAKEN` result.
--
-- Booking stores `date` + `anchorTime` ("HH:MM") + `duration` (enum), not a
-- timestamp range, so the range is derived by an IMMUTABLE function and used as
-- an index expression — no new column, so the Prisma model is unchanged.

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- [start, end) of a booking, as a naive timestamp (the engine's own clock:
-- `setUtcTime(date, anchorTime)`). Half-open, so back-to-back lessons
-- (BUFFER_MINUTES = 0) do not collide. Durations mirror
-- lib/booking-engine/duration.ts. make_time + text->int casts are immutable,
-- which an index expression requires (a plain `text::time` cast is not).
CREATE OR REPLACE FUNCTION booking_slot_range(d date, anchor text, dur "Duration")
RETURNS tsrange
LANGUAGE sql
IMMUTABLE
STRICT
PARALLEL SAFE
AS $$
  SELECT tsrange(
    d + make_time(split_part(anchor, ':', 1)::int, split_part(anchor, ':', 2)::int, 0),
    d + make_time(split_part(anchor, ':', 1)::int, split_part(anchor, ':', 2)::int, 0)
      + make_interval(mins => CASE dur
          WHEN 'ONE_HOUR'  THEN 60
          WHEN 'TWO_HOURS' THEN 120
          WHEN 'INTENSIVE' THEN 240
          WHEN 'FULL_DAY'  THEN 360
        END),
    '[)'
  )
$$;

-- Statuses must match OCCUPYING_STATUSES in lib/booking-engine/availability.ts:
-- whatever the engine treats as holding the slot, the DB refuses to overlap.
ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_instructor_slot_no_overlap"
  EXCLUDE USING gist (
    "instructorId" WITH =,
    booking_slot_range("date", "anchorTime", "duration") WITH &&
  )
  WHERE ("status" IN ('PENDING_PAYMENT', 'CONFIRMED', 'COMPLETED'));
