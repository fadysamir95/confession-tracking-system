-- A next-confession date the priest picks when recording attendance. Replaces
-- the date worked out from the allowed interval, and is cleared when the next
-- attendance is recorded. A calendar day, like "lastConfessionDate".

ALTER TABLE "Member" ADD COLUMN "nextConfessionDate" TEXT;
