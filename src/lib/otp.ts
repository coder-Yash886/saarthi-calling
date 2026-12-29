import { randomInt } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { digest, matches } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";

export type OtpPurpose = "LOGIN" | "PASSWORD_RESET";

const OTP_TTL_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

export function normalizeOtpIdentifier(raw: string): string {
  const trimmed = raw.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  const digits = trimmed.replace(/\D/g, "");
  const domain = (process.env.PHONE_EMAIL_DOMAIN || "phone.saarthi.local").trim();
  return digits ? `${digits}@${domain}` : trimmed.toLowerCase();
}

export async function createOtp(
  identifier: string,
  purpose: OtpPurpose,
): Promise<string> {
  const code = String(randomInt(100000, 1000000));
  const db = getDatabase();
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(
      "UPDATE sc_otp_codes SET consumed_at=UTC_TIMESTAMP() WHERE identifier=? AND purpose=? AND consumed_at IS NULL",
      [identifier, purpose],
    );
    await conn.execute(
      `INSERT INTO sc_otp_codes (identifier, code_hash, purpose, expires_at)
       VALUES (?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ${OTP_TTL_MINUTES} MINUTE))`,
      [identifier, digest(code), purpose],
    );
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  return code;
}

export async function verifyOtp(
  identifier: string,
  purpose: OtpPurpose,
  code: string,
  consume: boolean,
): Promise<{ valid: boolean; reason?: string }> {
  if (!/^\d{6}$/.test(code)) {
    return { valid: false, reason: "Enter a valid 6-digit verification code." };
  }
  const db = getDatabase();
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT id, code_hash, attempts
     FROM sc_otp_codes
     WHERE identifier=? AND purpose=? AND consumed_at IS NULL AND expires_at > UTC_TIMESTAMP()
     ORDER BY id DESC LIMIT 1`,
    [identifier, purpose],
  );
  if (!rows.length) {
    return { valid: false, reason: "Verification code expired or not found." };
  }
  const record = rows[0];
  if (Number(record.attempts) >= MAX_OTP_ATTEMPTS) {
    return { valid: false, reason: "Too many failed attempts. Request a new code." };
  }
  const ok = matches(digest(code), record.code_hash);
  if (!ok) {
    await db.execute(
      "UPDATE sc_otp_codes SET attempts = attempts + 1 WHERE id=?",
      [record.id],
    );
    return { valid: false, reason: "Invalid verification code." };
  }
  if (consume) {
    const [res] = await db.execute<ResultSetHeader>(
      "UPDATE sc_otp_codes SET consumed_at=UTC_TIMESTAMP() WHERE id=? AND consumed_at IS NULL",
      [record.id],
    );
    if (!res.affectedRows) {
      return { valid: false, reason: "Verification code already used." };
    }
  }
  return { valid: true };
}
