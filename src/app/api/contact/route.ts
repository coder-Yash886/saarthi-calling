import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/phone";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
  if (!rl.allowed) {
    return rateLimitResponse(
      "Too many inquiries submitted. Please wait a few minutes.",
      rl.retryAfterSeconds,
    );
  }

  try {
    const body = await req.json();

    // N12: Spam honeypot field — bots fill hidden fields; return silent 200 without storing
    const honeypot = typeof body.website === "string" ? body.website.trim() : "";
    if (honeypot) {
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    const name = sanitizeText(body.name, 100);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const message = sanitizeText(body.message, 2000);

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
      return NextResponse.json(
        { error: "Name, valid email, and message (min 5 chars) are required." },
        { status: 400 },
      );
    }

    const now = new Date();
    const consentExpires = new Date(now.getTime() + SEVEN_DAYS_MS);

    const inquiry = await prisma.contactInquiry.create({
      data: {
        name,
        email,
        message,
        consentedAt: now,
        consentExpires,
      },
    });

    const notifyTo =
      process.env.CONTACT_NOTIFY_EMAIL || process.env.SMTP_USER || process.env.ADMIN_EMAIL;
    if (notifyTo) {
      const mailResult = await sendEmail({
        to: notifyTo,
        subject: `Saarthi Calling Inquiry from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
      });
      if (!mailResult.sent) {
        console.error("Contact inquiry notification failed:", mailResult.error);
      }
    }

    return NextResponse.json({ inquiry }, { status: 201 });
  } catch (err) {
    console.error("POST /api/contact error:", err);
    return NextResponse.json({ error: "Failed to submit inquiry." }, { status: 500 });
  }
}
