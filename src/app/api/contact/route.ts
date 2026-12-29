import { response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
import { sendMail } from "@/lib/mailer";
import { checkRateLimit, clientKey } from "@/lib/rate-limit";
import { ensureSchema } from "@/lib/schema-bootstrap";

export async function POST(req: Request) {
  const limit = checkRateLimit(clientKey(req, "contact"), 10, 60_000);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many messages sent. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds), "Cache-Control": "private, no-store" } },
    );
  }
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    return response({ error: "Unsupported content type." }, 415);
  }

  const input = await req.json().catch(() => null);
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const email =
    typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const message = typeof input?.message === "string" ? input.message.trim() : "";

  if (
    !name ||
    name.length > 100 ||
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    message.length < 5 ||
    message.length > 4000
  ) {
    return response(
      { error: "Enter your name, a valid email, and a message (5–4000 chars)." },
      400,
    );
  }

  try {
    const db = getDatabase();
    await ensureSchema(db);
    await db.execute(
      "INSERT INTO sc_contact_messages (name, email, message) VALUES (?, ?, ?)",
      [name, email, message],
    );
  } catch {
    return response(
      { error: "Unable to save your message right now. Please try again." },
      503,
    );
  }

  const notifyTo =
    process.env.CONTACT_NOTIFY_EMAIL?.trim() || process.env.SMTP_USER?.trim();
  if (notifyTo) {
    await sendMail({
      to: notifyTo,
      replyTo: email,
      subject: `Saarthi Calling contact message from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    });
  }

  return response({ ok: true }, 201);
}
