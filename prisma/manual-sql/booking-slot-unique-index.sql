-- Run this once against your production database (e.g. via the Supabase SQL Editor,
-- or `psql`). Prisma's schema syntax can't express a *partial* unique index, so this
-- has to be applied by hand rather than through prisma/schema.prisma.
--
-- What it does: guarantees at the database level that two PENDING or CONFIRMED
-- bookings can never share the same date + time slot, even if two requests somehow
-- race past the application-level check in src/app/api/bookings/route.ts at the
-- exact same instant. Cancelled bookings are excluded, so a cancelled slot can be
-- rebooked freely.

CREATE UNIQUE INDEX IF NOT EXISTS booking_active_slot_unique
ON "Booking" ("bookingDate", "startTime")
WHERE status IN ('PENDING', 'CONFIRMED');
