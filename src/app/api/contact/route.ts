import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      return NextResponse.json(
        { error: "Name, valid email, and message are required." },
        { status: 400 },
      );
    }

    const inquiry = await prisma.contactInquiry.create({
      data: { name, email, message },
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
