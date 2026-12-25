import { NextRequest, NextResponse } from "next/server";
import { verifyOtpForIdentifier, normalizeIdentifier } from "@/lib/otp";
import { prisma } from "@/lib/prisma";
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { validateCsrf } from "@/lib/csrf";

export async function POST(req: NextRequest) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const body = await req.json();
    const identifier = typeof body.identifier === "string" ? body.identifier.trim() : "";
    const otp = typeof body.otp === "string" ? body.otp.trim() : "";

    if (!identifier || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Please enter the complete 6-digit OTP code." },
        { status: 400 },
      );
    }

    const ip = getClientIp(req);
    const normalized = normalizeIdentifier(identifier);
    const rl = checkRateLimit(`otp-verify:${ip}:${normalized}`, 5, 10 * 60 * 1000);
    if (!rl.allowed) {
      return rateLimitResponse(
        "Too many OTP verification attempts. Please try again later.",
        rl.retryAfterSeconds,
      );
    }

    const isEmail = normalized.includes("@");
    const phoneEmailDomain = process.env.PHONE_EMAIL_DOMAIN?.trim() || "phone.saarthi.local";
    const email = isEmail ? normalized : `${normalized.replace(/[^0-9]/g, "")}@${phoneEmailDomain}`;

    // N01: OTP only signs in existing active users; never auto-creates accounts.
    const user = await prisma.user.findFirst({
      where: isEmail ? { email: normalized } : { OR: [{ phone: normalized }, { email }] },
    });

    if (!user || user.isActive === false) {
      return NextResponse.json(
        { error: "Account not found or inactive. Contact your administrator." },
        { status: 401 },
      );
    }

    const result = await verifyOtpForIdentifier(identifier, otp, "LOGIN", true);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      sessionVersion: user.sessionVersion,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
      },
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return res;
  } catch (err) {
    console.error("Verify OTP error:", err);
    return NextResponse.json({ error: "Failed to verify OTP." }, { status: 500 });
  }
}
