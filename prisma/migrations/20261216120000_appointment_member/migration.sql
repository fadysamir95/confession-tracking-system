-- An appointment can be for a person in the list. If that person is deleted for
-- good, the appointment stays and simply loses the link.
ALTER TABLE "Appointment" ADD COLUMN "memberId" TEXT;

CREATE INDEX "Appointment_memberId_idx" ON "Appointment"("memberId");

ALTER TABLE "Appointment"
  ADD CONSTRAINT "Appointment_memberId_fkey"
  FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
