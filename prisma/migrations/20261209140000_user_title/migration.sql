-- Honorific chosen at registration: FR (القس) or HEGUMEN (القمص). Nullable for
-- accounts that predate it. "User" is not under RLS.

ALTER TABLE "User" ADD COLUMN "title" TEXT;
