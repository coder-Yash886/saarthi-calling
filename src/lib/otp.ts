import crypto from "crypto";
import { OtpPurpose } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/phone";

const OTP_TTL_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

export function generateNumericOtp(length = 6): string {
  const max = 10 ** length;
  const num = crypto.randomInt(0, max);
  return String(num).padStart(length, "0");
}

export function hashOtp(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

export function normalizeIdentifier(identifier: string): string {
  const trimmed = identifier.trim();
  if (trimmed.includes("@")) return trimmed.toLowerCase();
  return normalizePhone(trimmed) ?? trimmed.replace(/[\s-]+/g, "");
}

export async function invalidateActiveOtps(
  rawIdentifier: string,
  purpose: OtpPurpose,
): Promise<void> {
  const identifier = normalizeIdentifier(rawIdentifier);
  await prisma.otpCode.updateMany({
    where: { identifier, purpose, consumedAt: null },
    data: { consumedAt: new Date() },
  });
}

export async function createOtpForIdentifier(
  rawIdentifier: string,
  purpose: OtpPurpose,
): Promise<{ code: string; expiresAt: Date; identifier: string }> {
  const identifier = normalizeIdentifier(rawIdentifier);
  const code = generateNumericOtp(6);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

  await invalidateActiveOtps(identifier, purpose);

  await prisma.otpCode.create({
    data: {
      identifier,
      codeHash: hashOtp(code),
      purpose,
      expiresAt,
    },
  });

  return { code, expiresAt, identifier };
}

export async function verifyOtpForIdentifier(
  rawIdentifier: string,
  code: string,
  purpose: OtpPurpose,
  consume = true,
): Promise<{ ok: boolean; error?: string }> {
  const identifier = normalizeIdentifier(rawIdentifier);
  const record = await prisma.otpCode.findFirst({
    where: {
      identifier,
      purpose,
      consumedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!record) {
    return { ok: false, error: "No active verification code found. Please request a new OTP." };
  }

  if (record.expiresAt.getTime() < Date.now()) {
    return { ok: false, error: "Verification code has expired. Please request a new OTP." };
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    return { ok: false, error: "Too many failed attempts. Please request a new OTP." };
  }

  if (record.codeHash !== hashOtp(code.trim())) {
    await prisma.otpCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    return { ok: false, error: "Invalid 6-digit verification code." };
  }

  if (consume) {
    await prisma.otpCode.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
  }

  return { ok: true };
}
