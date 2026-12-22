import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGoogleOAuthConfig } from "@/lib/google-auth";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const google = getGoogleOAuthConfig();
    return NextResponse.json({
      ok: true,
      service: "saarthi-calling-backend",
      database: "connected",
      googleOAuthConfigured: google.isConfigured,
      emailOtpConfigured: Boolean(
        process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS,
      ),
      jwtConfigured: Boolean(process.env.JWT_ACCESS_SECRET),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database connection failed";
    return NextResponse.json(
      { ok: false, database: "error", error: message },
      { status: 500 },
    );
  }
}
