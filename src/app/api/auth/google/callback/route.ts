import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { digest, matches } from "@/lib/calling-auth";
import { hashPassword } from "@/lib/calling-password";
import { getDatabase } from "@/lib/db";
import { ensureSchema, recordAudit } from "@/lib/schema-bootstrap";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL?.trim() || url.origin;
  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";

  const jar = await cookies();
  const expectedState = jar.get("sc_oauth_state")?.value;
  jar.delete("sc_oauth_state");

  if (!code || !state || !expectedState || !matches(state, expectedState)) {
    return NextResponse.redirect(new URL("/login?error=google_failed", origin));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=google_unavailable", origin));
  }

  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI?.trim() ||
    `${origin}/api/auth/google/callback`;

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_failed", origin));
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(new URL("/login?error=google_failed", origin));
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_failed", origin));
    }
    const profile = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    const email = profile.email?.trim().toLowerCase() || "";
    if (!email || !profile.email_verified) {
      return NextResponse.redirect(new URL("/login?error=google_failed", origin));
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const isAdmin = !!adminEmail && matches(email, adminEmail);
    const db = getDatabase();
    await ensureSchema(db);

    if (!isAdmin) {
      const [rows] = await db.execute<RowDataPacket[]>(
        "SELECT approved FROM sc_accounts WHERE email=?",
        [email],
      );
      if (!rows.length) {
        const displayName = (profile.name || email.split("@")[0]).trim().slice(0, 100);
        const placeholderHash = await hashPassword(randomBytes(32).toString("hex"));
        await db.execute(
          "INSERT IGNORE INTO sc_accounts (email, name, password_hash, approved) VALUES (?, ?, ?, 0)",
          [email, displayName, placeholderHash],
        );
        return NextResponse.redirect(new URL("/login?error=pending_approval", origin));
      }
      if (!rows[0].approved) {
        return NextResponse.redirect(new URL("/login?error=pending_approval", origin));
      }
    }

    const sessionToken = (isAdmin ? "" : "member_") + randomBytes(32).toString("hex");
    if (isAdmin) {
      await db.query("DELETE FROM sc_sessions WHERE expires_at<=UTC_TIMESTAMP()");
      await db.execute(
        "INSERT INTO sc_sessions (token_hash, expires_at) VALUES (?, UTC_TIMESTAMP() + INTERVAL 8 HOUR)",
        [digest(sessionToken)],
      );
    } else {
      await db.query("DELETE FROM sc_member_sessions WHERE expires_at<=UTC_TIMESTAMP()");
      await db.execute(
        "INSERT INTO sc_member_sessions (token_hash, email, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL 8 HOUR)",
        [digest(sessionToken), email],
      );
    }

    jar.set("sc_session", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 28800,
    });

    await recordAudit(db, email, "google_login", isAdmin ? "admin" : "member");
    return NextResponse.redirect(new URL("/dashboard", origin));
  } catch {
    return NextResponse.redirect(new URL("/login?error=google_failed", origin));
  }
}
