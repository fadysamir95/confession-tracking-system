-- An appointment can mark its day as one without confessions, which replaces the
-- separate list of blocked days. The kinds are renamed to the ones the priest uses.

ALTER TABLE "Appointment" ADD COLUMN "blocksConfessions" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Appointment" SET "kind" = 'VISIT'   WHERE "kind" = 'HOME_VISIT';
UPDATE "Appointment" SET "kind" = 'SPECIAL' WHERE "kind" = 'OTHER';

DROP TABLE "BlockedDay";
