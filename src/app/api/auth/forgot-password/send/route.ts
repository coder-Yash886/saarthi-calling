import { NextRequest, NextResponse } from "next/server";
import { createOtpForIdentifier, invalidateActiveOtps, normalizeIdentifier } from "@/lib/otp";
import { sendEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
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

    const lookupIdentifier = normalizeIdentifier(identifier);
    const account = await prisma.user.findFirst({
      where: isEmail
        ? { email: lookupIdentifier }
        : { OR: [{ phone: lookupIdentifier }, { phone: identifier }] },
    });
    if (!account) {
      return NextResponse.json(
        { error: "No account found for this email or mobile number." },
        { status: 404 },
      );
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
          { error: `Failed to send reset email: ${mailResult.error || "SMTP error"}` },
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
          ? "6-digit verification code sent to your email."
          : "6-digit verification code generated (SMS/dev preview mode).",
      ...(process.env.NODE_ENV !== "production" && delivery !== "email" ? { devOtp: code } : {}),
    });
  } catch (err) {
    console.error("Forgot password send error:", err);
    return NextResponse.json({ error: "Failed to send reset code." }, { status: 500 });
  }
}
