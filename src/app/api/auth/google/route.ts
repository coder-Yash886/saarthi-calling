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
  try {
    const body = await req.json();
    const credential = typeof body.credential === "string" ? body.credential : "";
    if (!credential) {
      return NextResponse.json({ error: "Google credential token is required." }, { status: 400 });
    }

    const profile = await verifyGoogleIdToken(credential, req.nextUrl.origin);

    const existingByGoogle = await prisma.user.findUnique({
      where: { googleId: profile.googleId },
    });
    const existingByEmail = existingByGoogle
      ? existingByGoogle
      : await prisma.user.findUnique({ where: { email: profile.email } });

    const user = existingByEmail
      ? await prisma.user.update({
          where: { id: existingByEmail.id },
          data: {
            googleId: profile.googleId,
            emailVerified: existingByEmail.emailVerified || profile.emailVerified,
            name: existingByEmail.name || profile.name,
            avatar: existingByEmail.avatar || computeInitials(profile.name),
          },
        })
      : await prisma.user.create({
          data: {
            name: profile.name,
            email: profile.email,
            googleId: profile.googleId,
            avatar: computeInitials(profile.name),
            role: "Telecaller",
            authProvider: "GOOGLE",
            emailVerified: profile.emailVerified,
          },
        });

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
    console.error("Google token login error:", err);
    return NextResponse.json({ error: "Invalid Google credential." }, { status: 401 });
  }
}
