import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { authorized, digest, matches, response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return response({}, 415);
  const input = await req.json().catch(() => null);
  if (
    !matches(input?.email, process.env.ADMIN_EMAIL) ||
    !matches(input?.password, process.env.ADMIN_PASSWORD)
  )
    return response({}, 401);
  const token = randomBytes(32).toString("hex");
  const db = getDatabase();
  await db.query("DELETE FROM sc_sessions WHERE expires_at<=UTC_TIMESTAMP()");
  await db.execute(
    "INSERT INTO sc_sessions VALUES (?,UTC_TIMESTAMP()+INTERVAL 8 HOUR)",
    [digest(token)],
  );
  (await cookies()).set("sc_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 28800,
  });
  return response({ ok: true });
}
export async function DELETE() {
  const jar = await cookies();
  const token = jar.get("sc_session")?.value;
  if (token)
    await getDatabase().execute("DELETE FROM sc_sessions WHERE token_hash=?", [
      digest(token),
    ]);
  jar.delete("sc_session");
  return response({ ok: true });
}

export async function GET() {
  return response({ signedIn: await authorized() });
}
