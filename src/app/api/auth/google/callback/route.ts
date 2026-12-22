import { NextRequest, NextResponse } from "next/server";
import { exchangeGoogleCodeForProfile } from "@/lib/google-auth";
import {
  computeInitials,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GOOGLE_STATE_COOKIE } from "../route";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const oauthError = req.nextUrl.searchParams.get("error");
  const expectedState = req.cookies.get(GOOGLE_STATE_COOKIE)?.value;

  if (oauthError) {
    const res = NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(oauthError)}`, origin),
    );
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    return res;
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    const res = NextResponse.redirect(new URL("/login?error=google_state_mismatch", origin));
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    return res;
  }

  try {
    const profile = await exchangeGoogleCodeForProfile(code, origin);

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

    const res = NextResponse.redirect(new URL("/dashboard", origin));
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return res;
  } catch (err) {
    console.error("Google callback error:", err);
    const res = NextResponse.redirect(new URL("/login?error=google_auth_failed", origin));
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    return res;
  }
}
