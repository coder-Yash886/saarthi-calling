import { NextRequest, NextResponse } from "next/server";
import { createOtpForIdentifier, invalidateActiveOtps } from "@/lib/otp";
import { sendEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = typeof body.identifier === "string" ? body.identifier.trim() : "";

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
    const isPhone = /^[+]?[\d\s-]{10,15}$/.test(identifier);

    if (!isEmail && !isPhone) {
      return NextResponse.json(
        { error: "Please enter a valid work email or mobile number." },
        { status: 400 },
      );
    }

    if (isPhone && process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "SMS OTP is not configured. Please use your email address to receive the OTP." },
        { status: 400 },
      );
    }

    const { code, identifier: normalized } = await createOtpForIdentifier(identifier, "LOGIN");

    let delivery: "email" | "preview" = "preview";
    if (isEmail) {
      const mailResult = await sendEmail({
        to: normalized,
        subject: "Your Saarthi Calling Login OTP",
        text: `Your 6-digit login OTP is ${code}. It expires in 10 minutes.`,
        html: `<p>Your 6-digit Saarthi Calling login OTP is <strong>${code}</strong>.</p><p>This code expires in 10 minutes.</p>`,
      });
      if (!mailResult.sent) {
        await invalidateActiveOtps(normalized, "LOGIN");
        console.error("OTP email send failed:", mailResult.error);
        return NextResponse.json(
          { error: `Failed to send OTP email: ${mailResult.error || "SMTP error"}` },
          { status: 502 },
        );
      }
      delivery = "email";
    }

    return NextResponse.json({
      ok: true,
      delivery,
      message:
        delivery === "email"
          ? "6-digit OTP sent to your email."
          : "6-digit OTP generated (SMS/dev preview mode).",
      ...(process.env.NODE_ENV !== "production" && delivery !== "email" ? { devOtp: code } : {}),
    });
  } catch (err) {
    console.error("Send OTP error:", err);
    return NextResponse.json({ error: "Failed to send OTP." }, { status: 500 });
  }
}
