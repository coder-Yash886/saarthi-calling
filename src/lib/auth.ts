import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getJwtSecret } from "@/lib/jwt-secret";

export const SESSION_COOKIE_NAME = "sc_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
  sessionVersion?: number;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(
  payload: SessionPayload,
  ttlSeconds = SESSION_TTL_SECONDS,
): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
    ...(typeof payload.sessionVersion === "number"
      ? { sv: payload.sessionVersion }
      : {}),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || typeof payload.email !== "string") {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : "User",
      role: typeof payload.role === "string" ? payload.role : "TELECALLER",
      ...(typeof payload.sv === "number" ? { sessionVersion: payload.sv } : {}),
    };
  } catch {
    return null;
  }
}

export function getSessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function getSessionTokenFromRequest(req?: NextRequest): string | null {
  return req?.cookies?.get(SESSION_COOKIE_NAME)?.value ?? null;
}

async function findCurrentUser(session: SessionPayload | null) {
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      sessionVersion: true,
      phone: true,
      city: true,
      avatar: true,
      authProvider: true,
      emailVerified: true,
      callAlerts: true,
      followupReminders: true,
      dailySummary: true,
      createdAt: true,
    },
  });
  if (!user || user.isActive === false) {
    return null;
  }
  if (
    typeof session.sessionVersion === "number" &&
    typeof user.sessionVersion === "number" &&
    user.sessionVersion !== session.sessionVersion
  ) {
    return null;
  }
  return user;
}

export async function getCurrentUser() {
  return findCurrentUser(await getSessionFromCookies());
}

export async function getCurrentUserFromToken(token: string | null) {
  if (!token) return null;
  return findCurrentUser(await verifySessionToken(token));
}

export async function getCurrentUserFromRequest(req?: NextRequest) {
  const token = getSessionTokenFromRequest(req);
  if (token) {
    return getCurrentUserFromToken(token);
  }
  return getCurrentUser();
}

export function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
