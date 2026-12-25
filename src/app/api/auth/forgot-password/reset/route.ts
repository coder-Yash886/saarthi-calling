import { NextRequest, NextResponse } from "next/server";
import { normalizeIdentifier, verifyOtpForIdentifier } from "@/lib/otp";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { validateCsrf } from "@/lib/csrf";

export async function POST(req: NextRequest) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const body = await req.json();
    const identifier = typeof body.identifier === "string" ? body.identifier.trim() : "";
    const otp = typeof body.otp === "string" ? body.otp.trim() : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

    if (!identifier || !/^\d{6}$/.test(otp)) {
      return NextResponse.json({ error: "Valid 6-digit OTP is required." }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 },
      );
    }

    const ip = getClientIp(req);
    const normalized = normalizeIdentifier(identifier);
    const rl = checkRateLimit(`reset-confirm:${ip}:${normalized}`, 5, 10 * 60 * 1000);
    if (!rl.allowed) {
      return rateLimitResponse("Too many reset attempts. Please try again later.", rl.retryAfterSeconds);
    }

    const isEmail = normalized.includes("@");
    const user = await prisma.user.findFirst({
      where: isEmail
        ? { email: normalized }
        : { OR: [{ phone: normalized }, { phone: identifier }] },
    });

    if (!user || user.isActive === false) {
      return NextResponse.json({ error: "Invalid or expired verification code." }, { status: 400 });
    }

    const result = await verifyOtpForIdentifier(identifier, otp, "PASSWORD_RESET", true);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const passwordHash = await hashPassword(newPassword);
    // N08: Bump sessionVersion on password reset to revoke existing sessions
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        sessionVersion: { increment: 1 },
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Forgot password reset error:", err);
    return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });
  }
}
