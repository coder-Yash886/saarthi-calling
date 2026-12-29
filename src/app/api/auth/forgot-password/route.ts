import type { RowDataPacket } from "mysql2";
import { matches, response } from "@/lib/calling-auth";
import { hashPassword } from "@/lib/calling-password";
import { getDatabase } from "@/lib/db";
import { sendMail } from "@/lib/mailer";
import { createOtp, normalizeOtpIdentifier, verifyOtp } from "@/lib/otp";
import { checkRateLimit, clientKey } from "@/lib/rate-limit";
import { ensureSchema, recordAudit } from "@/lib/schema-bootstrap";

export async function POST(req: Request) {
  const limit = checkRateLimit(clientKey(req, "forgot"), 10, 60_000);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many password reset attempts. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds), "Cache-Control": "private, no-store" } },
    );
  }
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    return response({ error: "Unsupported content type." }, 415);
  }

  const input = await req.json().catch(() => null);
  const step = input?.step;
  const rawId = typeof input?.identifier === "string" ? input.identifier.trim() : "";

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawId);
  if (!isEmail) {
    return response(
      { error: "Enter your registered work email address to receive a reset code." },
      400,
    );
  }

  const identifier = normalizeOtpIdentifier(rawId);
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (adminEmail && matches(identifier, adminEmail)) {
    return response(
      { error: "Administrator password must be updated in environment configuration." },
      400,
    );
  }

  const db = getDatabase();

  try {
    await ensureSchema(db);
    if (step === "send") {
      const [rows] = await db.execute<RowDataPacket[]>(
        "SELECT email FROM sc_accounts WHERE email=?",
        [identifier],
      );
      if (rows.length) {
        const code = await createOtp(identifier, "PASSWORD_RESET");
        if (isEmail) {
          const mail = await sendMail({
            to: identifier,
            subject: "Reset your Saarthi Calling password",
            text: `Your 6-digit password reset verification code is: ${code}\n\nThis code expires in 10 minutes.`,
          });
          if (!mail.sent) {
            return response({ error: "Unable to send verification email." }, 503);
          }
        }
      }
      return response({ ok: true });
    }

    if (step === "verify") {
      const code = typeof input?.code === "string" ? input.code.trim() : "";
      const check = await verifyOtp(identifier, "PASSWORD_RESET", code, false);
      if (!check.valid) {
        return response({ error: check.reason || "Invalid verification code." }, 400);
      }
      return response({ ok: true });
    }

    if (step === "reset") {
      const code = typeof input?.code === "string" ? input.code.trim() : "";
      const newPassword = input?.newPassword;
      if (
        typeof newPassword !== "string" ||
        newPassword.length < 8 ||
        newPassword.length > 128
      ) {
        return response(
          { error: "Password must be between 8 and 128 characters." },
          400,
        );
      }

      const [rows] = await db.execute<RowDataPacket[]>(
        "SELECT email FROM sc_accounts WHERE email=?",
        [identifier],
      );
      if (!rows.length) {
        return response({ error: "Account not found." }, 404);
      }

      const check = await verifyOtp(identifier, "PASSWORD_RESET", code, true);
      if (!check.valid) {
        return response({ error: check.reason || "Invalid verification code." }, 400);
      }

      const passwordHash = await hashPassword(newPassword);
      await db.execute("UPDATE sc_accounts SET password_hash=? WHERE email=?", [
        passwordHash,
        identifier,
      ]);
      await db.execute("DELETE FROM sc_member_sessions WHERE email=?", [identifier]);
      await recordAudit(db, identifier, "password_reset");
      return response({ ok: true });
    }

    return response({ error: "Invalid reset step." }, 400);
  } catch {
    return response({ error: "Password reset service is temporarily unavailable." }, 503);
  }
}
