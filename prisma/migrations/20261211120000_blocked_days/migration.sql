-- Days on which the priest takes no confessions, each with a reason. A calendar
-- day like "lastConfessionDate". Tenant data, so it sits under Row-Level Security
-- exactly like the other tenant tables.

CREATE TABLE "BlockedDay" (
  "id"        TEXT NOT NULL,
  "tenantId"  TEXT NOT NULL,
  "date"      TEXT NOT NULL,
  "reason"    TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "BlockedDay_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BlockedDay_tenantId_date_key" ON "BlockedDay"("tenantId", "date");

ALTER TABLE "BlockedDay"
  ADD CONSTRAINT "BlockedDay_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "BlockedDay" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BlockedDay" FORCE  ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON "BlockedDay"
  USING      ("tenantId" = current_setting('app.tenant_id', true))
  WITH CHECK ("tenantId" = current_setting('app.tenant_id', true));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'confession_app') THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON "BlockedDay" TO confession_app';
  END IF;
END;
$$;
