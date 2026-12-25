import { NextRequest, NextResponse } from "next/server";
import { createOtpForIdentifier, invalidateActiveOtps, normalizeIdentifier } from "@/lib/otp";
import { sendEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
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
        { error: "Enter a valid work email or mobile number." },
        { status: 400 },
      );
    }

    if (isPhone && process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "SMS OTP is not configured. Please use your email address to reset your password." },
        { status: 400 },
      );
    }

    const ip = getClientIp(req);
    const lookupIdentifier = normalizeIdentifier(identifier);
    const ipLimit = checkRateLimit(`reset-send:ip:${ip}`, 10, 10 * 60 * 1000);
    if (!ipLimit.allowed) {
      return rateLimitResponse("Too many reset requests. Please try again later.", ipLimit.retryAfterSeconds);
    }
    const idLimit = checkRateLimit(`reset-send:id:${lookupIdentifier}`, 3, 10 * 60 * 1000);
    if (!idLimit.allowed) {
      return rateLimitResponse("Too many reset requests for this account. Please wait 10 minutes.", idLimit.retryAfterSeconds);
    }

    const account = await prisma.user.findFirst({
      where: isEmail
        ? { email: lookupIdentifier }
        : { OR: [{ phone: lookupIdentifier }, { phone: identifier }] },
    });

    // N12: Same response whether account exists or not (no enumeration)
    if (!account || account.isActive === false) {
      return NextResponse.json({
        ok: true,
        delivery: isEmail ? "email" : "preview",
        message: "If an active account matches this email, a 6-digit verification code has been sent.",
      });
    }

    const { code, identifier: normalized } = await createOtpForIdentifier(
      identifier,
      "PASSWORD_RESET",
    );

    let delivery: "email" | "preview" = "preview";
    if (isEmail) {
      const mailResult = await sendEmail({
        to: normalized,
        subject: "Saarthi Calling Password Reset OTP",
        text: `Your password reset code is ${code}. It expires in 10 minutes.`,
        html: `<p>Your Saarthi Calling password reset code is <strong>${code}</strong>.</p><p>This code expires in 10 minutes.</p>`,
      });
      if (!mailResult.sent) {
        await invalidateActiveOtps(normalized, "PASSWORD_RESET");
        console.error("Password reset email send failed:", mailResult.error);
        return NextResponse.json(
          { error: "Unable to send reset email right now. Please try again later." },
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
          ? "If an active account matches this email, a 6-digit verification code has been sent."
          : "6-digit verification code generated (SMS/dev preview mode).",
      ...(process.env.NODE_ENV !== "production" && delivery !== "email" ? { devOtp: code } : {}),
    });
  } catch (err) {
    console.error("Forgot password send error:", err);
    return NextResponse.json({ error: "Failed to send reset code." }, { status: 500 });
  }
}
