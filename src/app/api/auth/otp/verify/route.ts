import { NextRequest, NextResponse } from "next/server";
import { verifyOtpForIdentifier, normalizeIdentifier } from "@/lib/otp";
import { prisma } from "@/lib/prisma";
import {
  computeInitials,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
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

    const result = await verifyOtpForIdentifier(identifier, otp, "LOGIN", true);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    const normalized = normalizeIdentifier(identifier);
    const isEmail = normalized.includes("@");
    const phoneEmailDomain = process.env.PHONE_EMAIL_DOMAIN?.trim() || "phone.saarthi.local";
    const email = isEmail ? normalized : `${normalized.replace(/[^0-9]/g, "")}@${phoneEmailDomain}`;

    let user = await prisma.user.findFirst({
      where: isEmail ? { email: normalized } : { OR: [{ phone: normalized }, { email }] },
    });

    if (!user) {
      const displayName = isEmail ? normalized.split("@")[0] : `User ${normalized.slice(-4)}`;
      user = await prisma.user.create({
        data: {
          name: displayName,
          email,
          phone: isEmail ? null : normalized,
          avatar: computeInitials(displayName),
          role: "Telecaller",
          authProvider: "OTP",
          emailVerified: isEmail,
        },
      });
    }

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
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
