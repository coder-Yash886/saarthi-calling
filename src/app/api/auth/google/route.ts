import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  generateGoogleAuthUrl,
  getGoogleOAuthConfig,
  verifyGoogleIdToken,
} from "@/lib/google-auth";
import {
  computeInitials,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

export const GOOGLE_STATE_COOKIE = "sc_google_state";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const config = getGoogleOAuthConfig(origin);

  if (!config.isConfigured) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", origin));
  }

  const state = crypto.randomBytes(24).toString("hex");
  const authUrl = generateGoogleAuthUrl(state, origin);

  const res = NextResponse.redirect(authUrl);
  res.cookies.set(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 10, // 10 minutes
  });
  return res;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`google-token:${ip}`, 10, 60 * 1000);
  if (!rl.allowed) {
    return rateLimitResponse("Too many login attempts. Please wait a minute.", rl.retryAfterSeconds);
  }

  try {
    const body = await req.json();
    const credential = typeof body.credential === "string" ? body.credential : "";
    if (!credential) {
      return NextResponse.json({ error: "Google credential token is required." }, { status: 400 });
    }

    const profile = await verifyGoogleIdToken(credential, req.nextUrl.origin);

    // N03: Require verified email from Google
    if (!profile.emailVerified) {
      return NextResponse.json(
        { error: "Your Google email address must be verified to sign in." },
        { status: 403 },
      );
    }

    const existingByGoogle = await prisma.user.findUnique({
      where: { googleId: profile.googleId },
    });
    const existingByEmail = existingByGoogle
      ? existingByGoogle
      : await prisma.user.findUnique({ where: { email: profile.email } });

    // N01 & N03: Only link/sign in existing admin-created active users
    if (!existingByEmail || existingByEmail.isActive === false) {
      return NextResponse.json(
        { error: "Account not found or inactive. Contact your administrator." },
        { status: 403 },
      );
    }

    // N03: If the pre-existing account was never email-verified, clear any passwordHash
    // so a pre-created unverified password cannot be used to hijack the account.
    const shouldClearPassword = !existingByEmail.emailVerified && Boolean(existingByEmail.passwordHash);

    const user = await prisma.user.update({
      where: { id: existingByEmail.id },
      data: {
        googleId: profile.googleId,
        emailVerified: true,
        name: existingByEmail.name || profile.name,
        avatar: existingByEmail.avatar || computeInitials(profile.name),
        ...(shouldClearPassword ? { passwordHash: null } : {}),
      },
    });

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
    console.error("Google token login error:", err);
    return NextResponse.json({ error: "Invalid Google credential." }, { status: 401 });
  }
}
