# Deployment checklist

Ordered so that no step depends on a later one. Tick each item only after you
have verified it. Full technical detail is in the [README](../README.md).

## 1. Before deploying

- [ ] `npm run check` passes (lint, typecheck, Arabic strings, secrets scan, tests, build).
- [ ] Manual pass in a real browser on desktop and mobile: sign-in, the follow-up table, the "All" table, add and edit a person, record attendance, delete a record, extend a due date, WhatsApp reminder, switch language.
- [ ] Try two-step verification with a real authenticator app: scan the QR code, confirm the code, sign out and back in with a code, and try one recovery code.
- [ ] Review the default WhatsApp message in Settings. A template that is already saved does not change when the default in the code changes.

## 2. Database

- [ ] PostgreSQL, managed or self-hosted, not reachable from the public internet.
- [ ] Two separate roles: an owner (`DIRECT_DATABASE_URL`) and an application role (`DATABASE_URL`).
- [ ] Confirm the application role is **not** `SUPERUSER` and does **not** have `BYPASSRLS`. Otherwise tenant isolation is silently disabled:

  ```sql
  SELECT rolname, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = 'confession_app';
  ```

  Both columns must be `false`.
- [ ] Run `npm run db:deploy` (applies migrations and the row-level security policies).

## 3. Secrets and environment

Keep these in the platform's secret store, not in a file inside the project.

- [ ] `DATABASE_URL` and `DIRECT_DATABASE_URL`
- [ ] `APP_URL`: the public HTTPS origin (password-reset links are built from it).
- [ ] `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_SECURE`. Without them password reset fails in production.
- [ ] `TWO_FACTOR_ENCRYPTION_KEY`. Without it nobody can enable two-step verification.

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
  ```

  Keep a copy somewhere safe. Do not change it once users have enrolled, or their stored secrets can no longer be read.
- [ ] Send a real password-reset email and confirm it arrives.

## 4. First account

- [ ] Set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8+ characters, unique), then run `npm run db:seed` once.
- [ ] Remove the `ADMIN_*` variables from the environment afterwards.
- [ ] Sign in, change the password and enable two-step verification.

## 5. Run and network

- [ ] `npm run build`, then `npm run start` (or `npm run start:standalone`). Pass secrets at runtime only.
- [ ] Terminate HTTPS at a trusted reverse proxy and forward the original `Host` (or `X-Forwarded-Host`), otherwise forms fail with "Invalid Server Actions request".
- [ ] Restrict network access to what is needed.
- [ ] Bible: `data/bible.json` is not in git. Copy it to the server's project folder **before** `npm run build` (the build then carries it into the standalone bundle), or put it in `data/` next to the running app. Without it `/bible` shows a "not installed" notice and the rest of the app works. Open `/bible` and search a word to confirm.
- [ ] Run `npm run smoke` against the public URL if possible.

## 6. Backups

- [ ] Daily `pg_dump` in custom format, encrypted with gpg, stored off the database host, keeping at least 14 copies.
- [ ] **Test a restore** into a scratch database before entering real data, then delete the file and the scratch database.
- [ ] Run the isolation tests after any restore to confirm the security policies survived.

## 7. First priest

- [ ] Create an invitation:

  ```bash
  npm run invite:new
  ```

  The code is shown once, works once, and expires after 14 days. Send it over a private channel.
- [ ] The priest registers at `/register` with the code (full name, date of birth, email, password).
- [ ] With accounts for two different priests, confirm that neither can see the other's data.

## 8. Privacy before real records

- [ ] The deployment is private and HTTPS-only.
- [ ] The administrative note on a person is used only for non-sensitive operational context.
- [ ] Exported CSV files are handled and deleted according to local policy.
- [ ] Timezone and follow-up thresholds match how the priests work.
- [ ] Access is limited to people who are authorised to see attendance dates.

## 9. After launch

- [ ] Start with one or two priests before widening access.
- [ ] Watch database health and disk space.
- [ ] Review the audit log during the first week.
- [ ] Schedule a restore test every quarter.
