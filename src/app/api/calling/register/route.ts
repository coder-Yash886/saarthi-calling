import { getDatabase } from "@/lib/db";
import { response } from "@/lib/calling-auth";
import { hashPassword } from "@/lib/calling-password";

export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return response({}, 415);
  const input = await req.json().catch(() => null);
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const email =
    typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = input?.password;
  if (
    !name ||
    name.length > 100 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  )
    return response(
      {
        error: "Enter a name, valid email and a password of 12–128 characters.",
      },
      400,
    );
  if (email === process.env.ADMIN_EMAIL?.trim().toLowerCase())
    return response({ ok: true, pendingApproval: true });
  try {
    const hash = await hashPassword(password);
    await getDatabase().execute(
      "INSERT IGNORE INTO sc_accounts (email,name,password_hash) VALUES (?,?,?)",
      [email, name, hash],
    );
    return response({ ok: true, pendingApproval: true });
  } catch {
    return response(
      { error: "Account creation is temporarily unavailable." },
      503,
    );
  }
}
