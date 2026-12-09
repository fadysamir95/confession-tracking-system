-- The priest's diary: baptisms, home visits and other appointments, shown on the
-- calendar page. Tenant data, so it sits under Row-Level Security like the rest.

CREATE TABLE "Appointment" (
  "id"        TEXT NOT NULL,
  "tenantId"  TEXT NOT NULL,
  "kind"      TEXT NOT NULL,
  "date"      TEXT NOT NULL,
  "time"      TEXT,
  "name"      TEXT NOT NULL,
  "notes"     TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Appointment_tenantId_date_idx" ON "Appointment"("tenantId", "date");

ALTER TABLE "Appointment"
  ADD CONSTRAINT "Appointment_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Appointment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Appointment" FORCE  ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON "Appointment"
  USING      ("tenantId" = current_setting('app.tenant_id', true))
  WITH CHECK ("tenantId" = current_setting('app.tenant_id', true));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'confession_app') THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON "Appointment" TO confession_app';
  END IF;
END;
$$;
