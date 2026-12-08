import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import {
  base32Encode,
  generateRecoveryCode,
  generateSecret,
  normalizeCode,
  normalizeRecoveryCode,
  otpauthUri,
  verifyTotp,
} from "@/lib/totp";
import { DomainError } from "@/server/errors";
import { prisma } from "@/server/db";
import { verifyPassword } from "@/server/password";

const ISSUER = "Confession Attendance";
const RECOVERY_CODE_COUNT = 10;
const PENDING_COOKIE =
  process.env.NODE_ENV === "production" ? "__Host-confession_2fa" : "confession_2fa";
const PENDING_TTL_MS = 5 * 60 * 1_000;
const MAX_CODE_FAILURES = 5;
const FAILURE_WINDOW_MS = 15 * 60 * 1_000;

/**
 * The key that encrypts stored secrets and signs the half-finished login.
 *
 * Read lazily and refused when absent or the wrong size: a deployment that has
 * not set it simply cannot turn two-factor on, which is better than quietly
 * storing secrets under a key everybody can read in the source.
 */
function encryptionKey(): Buffer | null {
  const raw = process.env.TWO_FACTOR_ENCRYPTION_KEY;
  if (!raw) return null;
  const key = Buffer.from(raw, "base64");
  return key.length === 32 ? key : null;
}

export function isTwoFactorAvailable(): boolean {
  return encryptionKey() !== null;
}

function requireKey(): Buffer {
  const key = encryptionKey();
  if (!key) throw new DomainError("TWO_FACTOR_NOT_CONFIGURED");
  return key;
}

function subKey(label: string): Buffer {
  return createHmac("sha256", requireKey()).update(label).digest();
}

function encryptSecret(secret: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", subKey("totp-secret"), iv);
  const body = Buffer.concat([cipher.update(secret), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map((b) => b.toString("base64url")).join(".");
}

function decryptSecret(stored: string): Buffer | null {
  try {
    const [iv, tag, body] = stored.split(".").map((p) => Buffer.from(p, "base64url"));
    const decipher = createDecipheriv("aes-256-gcm", subKey("totp-secret"), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]);
  } catch {
    return null;
  }
}

function hashRecoveryCode(code: string): string {
  return createHash("sha256").update(`recovery:${normalizeRecoveryCode(code)}`).digest("hex");
}

// ---------------------------------------------------------------------------
// The half-finished login
// ---------------------------------------------------------------------------

function sign(payload: string): string {
  return createHmac("sha256", subKey("pending-login")).update(payload).digest("base64url");
}

/** Remember that this browser got the password right and still owes a code. */
export async function setPendingLogin(userId: string): Promise<void> {
  const expires = Date.now() + PENDING_TTL_MS;
  const payload = `${userId}.${expires}`;
  (await cookies()).set(PENDING_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: PENDING_TTL_MS / 1_000,
  });
}

export async function readPendingLogin(): Promise<string | null> {
  if (!isTwoFactorAvailable()) return null;
  const value = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!value) return null;
  const [userId, expires, signature] = value.split(".");
  if (!userId || !expires || !signature) return null;
  const expected = Buffer.from(sign(`${userId}.${expires}`));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return Number(expires) > Date.now() ? userId : null;
}

export async function clearPendingLogin(): Promise<void> {
  (await cookies()).delete(PENDING_COOKIE);
}

// ---------------------------------------------------------------------------
// Throttling the second step
// ---------------------------------------------------------------------------

const throttleKey = (userId: string) =>
  createHash("sha256").update(`totp:${userId}`).digest("hex");

async function isBlocked(userId: string): Promise<boolean> {
  const row = await prisma.authThrottle.findUnique({ where: { key: throttleKey(userId) } });
  return Boolean(row?.blockedUntil && row.blockedUntil > new Date());
}

async function registerFailure(userId: string): Promise<void> {
  const key = throttleKey(userId);
  const now = new Date();
  const current = await prisma.authThrottle.findUnique({ where: { key } });
  const expired = !current || now.getTime() - current.windowStartedAt.getTime() > FAILURE_WINDOW_MS;
  const failureCount = expired ? 1 : current.failureCount + 1;
  const blockedUntil =
    failureCount >= MAX_CODE_FAILURES ? new Date(now.getTime() + FAILURE_WINDOW_MS) : null;
  await prisma.authThrottle.upsert({
    where: { key },
    update: {
      failureCount,
      windowStartedAt: expired ? now : current.windowStartedAt,
      blockedUntil,
    },
    create: { key, failureCount, windowStartedAt: now, blockedUntil },
  });
}

// ---------------------------------------------------------------------------
// Verifying a code
// ---------------------------------------------------------------------------

/**
 * Check an authenticator code or, failing that, a recovery code.
 *
 * Both are single-use. A TOTP code is claimed by moving `totpLastStep` forward
 * with a conditional update, and a recovery code by stamping `usedAt` with one;
 * in each case the database decides who won, so two simultaneous submissions of
 * the same code cannot both succeed.
 */
export async function verifySecondFactor(userId: string, input: string): Promise<boolean> {
  if (await isBlocked(userId)) return false;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { totpSecretEnc: true, totpEnabledAt: true },
  });
  if (!user?.totpSecretEnc || !user.totpEnabledAt) return false;

  if (await claimTotp(userId, user.totpSecretEnc, input)) {
    await prisma.authThrottle.deleteMany({ where: { key: throttleKey(userId) } });
    return true;
  }

  const recovery = normalizeRecoveryCode(input);
  if (recovery.length === 10) {
    const claimed = await prisma.recoveryCode.updateMany({
      where: { userId, codeHash: hashRecoveryCode(recovery), usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 1) {
      await prisma.authThrottle.deleteMany({ where: { key: throttleKey(userId) } });
      return true;
    }
  }

  await registerFailure(userId);
  return false;
}

async function claimTotp(userId: string, secretEnc: string, input: string): Promise<boolean> {
  if (normalizeCode(input).length !== 6) return false;
  const secret = decryptSecret(secretEnc);
  if (!secret) return false;
  const step = verifyTotp(secret, input);
  if (step === null) return false;
  const claimed = await prisma.user.updateMany({
    where: {
      id: userId,
      OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }],
    },
    data: { totpLastStep: step },
  });
  return claimed.count === 1;
}

// ---------------------------------------------------------------------------
// Turning it on and off
// ---------------------------------------------------------------------------

export async function isTwoFactorEnabled(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { totpSecretEnc: true, totpEnabledAt: true },
  });
  return Boolean(user?.totpSecretEnc && user.totpEnabledAt);
}

/** Begin setup: make a fresh secret and keep it, unconfirmed, until a code proves the app has it. */
export async function beginSetup(
  userId: string,
  account: string,
): Promise<{ secret: string; uri: string }> {
  requireKey();
  if (await isTwoFactorEnabled(userId)) throw new DomainError("TWO_FACTOR_ALREADY_ENABLED");

  const secret = generateSecret();
  await prisma.user.update({
    where: { id: userId },
    data: { totpSecretEnc: encryptSecret(secret), totpEnabledAt: null, totpLastStep: null },
  });
  return {
    secret: base32Encode(secret).replace(/(.{4})/g, "$1 ").trim(),
    uri: otpauthUri({ secret, account, issuer: ISSUER }),
  };
}

/** Confirm setup with a code from the app, switch the factor on, and issue recovery codes. */
export async function confirmSetup(userId: string, code: string): Promise<string[]> {
  requireKey();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { totpSecretEnc: true, totpEnabledAt: true },
  });
  if (!user?.totpSecretEnc || user.totpEnabledAt) throw new DomainError("INVALID_TWO_FACTOR_CODE");
  if (await isBlocked(userId)) throw new DomainError("INVALID_TWO_FACTOR_CODE");

  const secret = decryptSecret(user.totpSecretEnc);
  const step = secret ? verifyTotp(secret, code) : null;
  if (step === null) {
    await registerFailure(userId);
    throw new DomainError("INVALID_TWO_FACTOR_CODE");
  }

  const codes = Array.from({ length: RECOVERY_CODE_COUNT }, generateRecoveryCode);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { totpEnabledAt: new Date(), totpLastStep: step },
    }),
    prisma.recoveryCode.deleteMany({ where: { userId } }),
    prisma.recoveryCode.createMany({
      data: codes.map((c) => ({ userId, codeHash: hashRecoveryCode(c) })),
    }),
  ]);
  return codes;
}

/** Turn it off. Needs the password *and* a current code, so a hijacked session cannot strip it. */
export async function disableTwoFactor(
  userId: string,
  password: string,
  code: string,
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !(await verifyPassword(user.passwordHash, password))) {
    throw new DomainError("INVALID_PASSWORD");
  }
  if (!(await verifySecondFactor(userId, code))) {
    throw new DomainError("INVALID_TWO_FACTOR_CODE");
  }
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { totpSecretEnc: null, totpEnabledAt: null, totpLastStep: null },
    }),
    prisma.recoveryCode.deleteMany({ where: { userId } }),
  ]);
}

export async function countUnusedRecoveryCodes(userId: string): Promise<number> {
  return prisma.recoveryCode.count({ where: { userId, usedAt: null } });
}
