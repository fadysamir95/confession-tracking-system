-- The account holder's date of birth, collected at registration. Nullable so
-- accounts created before the field existed stay valid. "User" is not under RLS
-- (identity tables are read before any tenant context exists).

ALTER TABLE "User" ADD COLUMN "birthDate" DATE;
