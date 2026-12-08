import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/server/db";
import { base32Decode, hotp, stepAt } from "@/lib/totp";
import { DomainError } from "@/server/errors";
import {
  beginSetup,
  confirmSetup,
  disableTwoFactor,
  isTwoFactorEnabled,
  verifySecondFactor,
} from "@/server/two-factor";
import type { TenantContext } from "@/server/auth";
import { resetDatabase, seedTenant } from "./harness";

let parish: TenantContext;
let userId: string;

/** A valid code for `offset` steps from now, from the secret `beginSetup` handed out. */
const codeFor = (secret: string, offset = 0) =>
  hotp(base32Decode(secret), stepAt(Date.now()) + offset);

async function enrol(): Promise<{ secret: string; recoveryCodes: string[] }> {
  const { secret } = await beginSetup(userId, "priest@example.com");
  const recoveryCodes = await confirmSetup(userId, codeFor(secret));
  return { secret, recoveryCodes };
}

beforeEach(async () => {
  await resetDatabase(prisma);
  parish = await seedTenant(prisma, { name: "St. Mark" });
  userId = parish.user.id;
});

afterAll(async () => {
  await resetDatabase(prisma);
});

describe("two-step verification", () => {
  it("is off by default, and an unconfirmed setup does not turn it on", async () => {
    expect(await isTwoFactorEnabled(userId)).toBe(false);
    await beginSetup(userId, "priest@example.com");
    expect(await isTwoFactorEnabled(userId)).toBe(false);
    expect(await verifySecondFactor(userId, "123456")).toBe(false);
  });

  it("refuses to confirm with a wrong code", async () => {
    await beginSetup(userId, "priest@example.com");
    await expect(confirmSetup(userId, "000000")).rejects.toBeInstanceOf(DomainError);
    expect(await isTwoFactorEnabled(userId)).toBe(false);
  });

  it("turns on once a real code is shown, and issues ten recovery codes", async () => {
    const { recoveryCodes } = await enrol();
    expect(await isTwoFactorEnabled(userId)).toBe(true);
    expect(new Set(recoveryCodes).size).toBe(10);
  });

  it("never stores the secret or the recovery codes in the clear", async () => {
    const { secret, recoveryCodes } = await enrol();
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.totpSecretEnc).not.toContain(secret.replace(/ /g, ""));
    const rows = await prisma.recoveryCode.findMany({ where: { userId } });
    for (const code of recoveryCodes) {
      expect(rows.some((r) => r.codeHash.includes(code.replace("-", "")))).toBe(false);
    }
  });

  it("accepts a fresh code once and refuses the same code again", async () => {
    const { secret } = await enrol();
    // Enrolment consumed the current step, so the next step's code is the next valid one.
    const next = codeFor(secret, 1);
    expect(await verifySecondFactor(userId, next)).toBe(true);
    expect(await verifySecondFactor(userId, next)).toBe(false);
  });

  it("accepts each recovery code exactly once", async () => {
    const { recoveryCodes } = await enrol();
    expect(await verifySecondFactor(userId, recoveryCodes[0].toLowerCase())).toBe(true);
    expect(await verifySecondFactor(userId, recoveryCodes[0])).toBe(false);
    expect(await verifySecondFactor(userId, recoveryCodes[1])).toBe(true);
  });

  it("locks the second step after repeated wrong codes, even for a right one", async () => {
    const { secret } = await enrol();
    for (let i = 0; i < 5; i++) {
      expect(await verifySecondFactor(userId, "000000")).toBe(false);
    }
    expect(await verifySecondFactor(userId, codeFor(secret, 1))).toBe(false);
  });

  it("cannot be turned off without the password", async () => {
    const { secret } = await enrol();
    await expect(
      disableTwoFactor(userId, "not the password", codeFor(secret, 1)),
    ).rejects.toBeInstanceOf(DomainError);
    expect(await isTwoFactorEnabled(userId)).toBe(true);
  });
});
