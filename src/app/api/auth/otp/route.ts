import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { RowDataPacket } from "mysql2";
import { digest, matches, response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
import { sendMail } from "@/lib/mailer";
import { createOtp, verifyOtp } from "@/lib/otp";
import { checkRateLimit, clientKey } from "@/lib/rate-limit";
import { ensureSchema } from "@/lib/schema-bootstrap";

export async function POST(req: Request) {
  const limit = checkRateLimit(clientKey(req, "otp"), 10, 60_000);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many OTP requests. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds), "Cache-Control": "private, no-store" } },
    );
  }
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    return response({ error: "Unsupported content type." }, 415);
  }
  const input = await req.json().catch(() => null);
  const action = input?.action;
  const email =
    typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";

  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response({ error: "Enter a valid work email." }, 400);
  }

  const db = getDatabase();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const isAdmin = !!adminEmail && matches(email, adminEmail);

  try {
    await ensureSchema(db);
    if (action === "send") {
      let allowed = isAdmin;
      if (!allowed) {
        const [rows] = await db.execute<RowDataPacket[]>(
          "SELECT approved FROM sc_accounts WHERE email=?",
          [email],
        );
        allowed = rows.length > 0 && Boolean(rows[0].approved);
      }

      if (allowed) {
        const code = await createOtp(email, "LOGIN");
        const mail = await sendMail({
          to: email,
          subject: "Your Saarthi Calling sign-in code",
          text: `Your 6-digit Saarthi Calling sign-in code is: ${code}\n\nThis code expires in 10 minutes.`,
        });
        if (!mail.sent) {
          return response({ error: "Email delivery is currently unavailable." }, 503);
        }
      }

      return response({
        ok: true,
        message: "If your account is approved, a 6-digit code has been sent.",
      });
    }

    if (action === "verify") {
      const code = typeof input?.code === "string" ? input.code.trim() : "";
      if (!isAdmin) {
        const [rows] = await db.execute<RowDataPacket[]>(
          "SELECT approved FROM sc_accounts WHERE email=?",
          [email],
        );
        if (!rows.length || !rows[0].approved) {
          return response({ error: "Invalid or unapproved account." }, 401);
        }
      }

      const check = await verifyOtp(email, "LOGIN", code, true);
      if (!check.valid) {
        return response({ error: check.reason || "Invalid verification code." }, 401);
      }

      const token = (isAdmin ? "" : "member_") + randomBytes(32).toString("hex");
      if (isAdmin) {
        await db.query("DELETE FROM sc_sessions WHERE expires_at<=UTC_TIMESTAMP()");
        await db.execute(
          "INSERT INTO sc_sessions (token_hash, expires_at) VALUES (?, UTC_TIMESTAMP() + INTERVAL 8 HOUR)",
          [digest(token)],
        );
      } else {
        await db.query("DELETE FROM sc_member_sessions WHERE expires_at<=UTC_TIMESTAMP()");
        await db.execute(
          "INSERT INTO sc_member_sessions (token_hash, email, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL 8 HOUR)",
          [digest(token), email],
        );
      }

      (await cookies()).set("sc_session", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 28800,
      });

      return response({ ok: true });
    }

    return response({ error: "Invalid action." }, 400);
  } catch {
    return response({ error: "Authentication service is temporarily unavailable." }, 503);
  }
}
