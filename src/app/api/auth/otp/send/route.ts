import { NextRequest, NextResponse } from "next/server";
import { createOtpForIdentifier, invalidateActiveOtps, normalizeIdentifier } from "@/lib/otp";
import { sendEmail } from "@/lib/mailer";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { validateCsrf } from "@/lib/csrf";

export async function POST(req: NextRequest) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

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

    const ip = getClientIp(req);
    const normalized = normalizeIdentifier(identifier);
    const ipLimit = checkRateLimit(`otp-send:ip:${ip}`, 10, 10 * 60 * 1000);
    if (!ipLimit.allowed) {
      return rateLimitResponse("Too many OTP requests. Please try again later.", ipLimit.retryAfterSeconds);
    }
    const idLimit = checkRateLimit(`otp-send:id:${normalized}`, 3, 10 * 60 * 1000);
    if (!idLimit.allowed) {
      return rateLimitResponse("Too many OTP requests for this account. Please wait 10 minutes.", idLimit.retryAfterSeconds);
    }

    const { code, identifier: otpIdentifier } = await createOtpForIdentifier(identifier, "LOGIN");

    let delivery: "email" | "preview" = "preview";
    if (isEmail) {
      const mailResult = await sendEmail({
        to: otpIdentifier,
        subject: "Your Saarthi Calling Login OTP",
        text: `Your 6-digit login OTP is ${code}. It expires in 10 minutes.`,
        html: `<p>Your 6-digit Saarthi Calling login OTP is <strong>${code}</strong>.</p><p>This code expires in 10 minutes.</p>`,
      });
      if (!mailResult.sent) {
        await invalidateActiveOtps(otpIdentifier, "LOGIN");
        console.error("OTP email send failed:", mailResult.error);
        return NextResponse.json(
          { error: "Unable to send OTP email right now. Please try again later." },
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
