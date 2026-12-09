-- Weekdays on which the priest takes no confessions as a rule (0 = Sunday ... 6 = Saturday).
ALTER TABLE "TenantSettings"
  ADD COLUMN "noConfessionWeekdays" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[];
