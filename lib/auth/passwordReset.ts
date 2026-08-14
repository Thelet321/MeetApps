import { randomBytes, createHash } from "crypto";
import { prisma } from "@/lib/db";

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Returns the raw token — only this value goes in the emailed link, never tokenHash. */
export async function createCustomerResetToken(customerId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await prisma.passwordResetToken.create({
    data: { tokenHash: hashToken(token), customerId, expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
  });
  return token;
}

export async function createAdminResetToken(adminUserId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await prisma.passwordResetToken.create({
    data: { tokenHash: hashToken(token), adminUserId, expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
  });
  return token;
}

/**
 * One-time use: marks the token consumed as part of the same lookup, so it
 * can't be replayed. `expectedKind` must match which reset form is calling
 * this — without it, a customer token submitted to the admin form (or vice
 * versa, e.g. a mixed-up link/paste) would get silently burned with nothing
 * actually reset, forcing the real owner to request a whole new email.
 */
export async function consumeResetToken(
  token: string,
  expectedKind: "customer" | "admin",
): Promise<{ customerId: string | null; adminUserId: string | null } | null> {
  const tokenHash = hashToken(token);
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!record || record.usedAt || record.expiresAt < new Date()) return null;
  const matchesExpectedKind = expectedKind === "customer" ? record.customerId !== null : record.adminUserId !== null;
  if (!matchesExpectedKind) return null;

  await prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
  return { customerId: record.customerId, adminUserId: record.adminUserId };
}
