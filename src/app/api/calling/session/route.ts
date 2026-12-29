import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { authorized, digest, matches, response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
import { verifyPassword } from "@/lib/calling-password";
import { checkRateLimit, clientKey } from "@/lib/rate-limit";
import { ensureSchema, recordAudit } from "@/lib/schema-bootstrap";
import type { RowDataPacket } from "mysql2";
export async function POST(req: Request) {
  const limit = checkRateLimit(clientKey(req, "session"), 20, 60_000);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many sign-in attempts. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds), "Cache-Control": "private, no-store" } },
    );
  }
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return response({}, 415);
  const input = await req.json().catch(() => null);
  const db = getDatabase();
  try {
    await ensureSchema(db);
  } catch {
    return response({ error: "Database unavailable" }, 503);
  }
  const admin =
    matches(input?.email, process.env.ADMIN_EMAIL) &&
    matches(input?.password, process.env.ADMIN_PASSWORD);
  let email = process.env.ADMIN_EMAIL || "";
  if (!admin) {
    if (
      typeof input?.email !== "string" ||
      typeof input?.password !== "string" ||
      input.email.length > 254 ||
      input.password.length > 128
    )
      return response({}, 401);
    email = input.email.trim().toLowerCase();
    try {
      const [rows] = await getDatabase().execute<RowDataPacket[]>(
        "SELECT password_hash,approved FROM sc_accounts WHERE email=?",
        [email],
      );
      if (
        !rows.length ||
        !rows[0].approved ||
        !(await verifyPassword(input.password, rows[0].password_hash))
      )
        return response({}, 401);
    } catch {
      return response({}, 503);
    }
  }
  const token = (admin ? "" : "member_") + randomBytes(32).toString("hex");
  await db.query("DELETE FROM sc_sessions WHERE expires_at<=UTC_TIMESTAMP()");
  if (admin)
    await db.execute(
      "INSERT INTO sc_sessions (token_hash,expires_at) VALUES (?,UTC_TIMESTAMP()+INTERVAL 8 HOUR)",
      [digest(token)],
    );
  else {
    await db.query(
      "DELETE FROM sc_member_sessions WHERE expires_at<=UTC_TIMESTAMP()",
    );
    await db.execute(
      "INSERT INTO sc_member_sessions VALUES (?,?,UTC_TIMESTAMP()+INTERVAL 8 HOUR)",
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
  await recordAudit(db, email, "login", admin ? "admin" : "member");
  return response({ ok: true });
}
export async function DELETE() {
  const jar = await cookies();
  const token = jar.get("sc_session")?.value;
  if (token)
    await getDatabase().execute(
      token.startsWith("member_")
        ? "DELETE FROM sc_member_sessions WHERE token_hash=?"
        : "DELETE FROM sc_sessions WHERE token_hash=?",
      [digest(token)],
    );
  jar.delete("sc_session");
  return response({ ok: true });
}

export async function GET() {
  return response({ signedIn: await authorized() });
}
