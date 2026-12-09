-- An appointment can span several days (trip, retreat, conference), and can stop
-- confessions for all of that span or for a stretch inside it.
ALTER TABLE "Appointment"
  ADD COLUMN "endDate"   TEXT,
  ADD COLUMN "blockFrom" TEXT,
  ADD COLUMN "blockTo"   TEXT;
