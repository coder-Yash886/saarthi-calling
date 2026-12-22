import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGoogleOAuthConfig } from "@/lib/google-auth";
import { diagnoseDatabaseEnv, resolveDatabaseConfig } from "@/lib/database-url";

function getRuntimeConfigSummary() {
  const google = getGoogleOAuthConfig();
  return {
    googleOAuthConfigured: google.isConfigured,
    emailOtpConfigured: Boolean(
      process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS,
    ),
    smtpHostConfigured: Boolean(process.env.SMTP_HOST),
    smtpPortConfigured: Boolean(process.env.SMTP_PORT),
    smtpUserConfigured: Boolean(process.env.SMTP_USER),
    smtpPassConfigured: Boolean(process.env.SMTP_PASS),
    smtpFromEmailConfigured: Boolean(process.env.SMTP_FROM_EMAIL),
    jwtConfigured: Boolean(process.env.JWT_ACCESS_SECRET),
    refreshJwtConfigured: Boolean(process.env.JWT_REFRESH_SECRET),
    publicAppUrlConfigured: Boolean(process.env.NEXT_PUBLIC_APP_URL),
    adminPasswordConfigured: Boolean(process.env.ADMIN_PASSWORD),
  };
}

export async function GET() {
  const configSummary = getRuntimeConfigSummary();
  try {
    await prisma.$queryRaw`SELECT 1`;
    const databaseConfig = resolveDatabaseConfig();
    return NextResponse.json({
      ok: true,
      service: "saarthi-calling-backend",
      database: "connected",
      ...configSummary,
      databaseUrlSource: databaseConfig.urlSource,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database connection failed";
    const databaseConfig = resolveDatabaseConfig();
    return NextResponse.json(
      {
        ok: false,
        database: "error",
        error: message,
        ...configSummary,
        databaseUrlSource: databaseConfig.urlSource ?? null,
        databaseDirectUrlSource: databaseConfig.directUrlSource ?? null,
        ...(databaseConfig.issues.length > 0
          ? {
              databaseEnvIssues: databaseConfig.issues,
              databaseEnvDiagnostics: diagnoseDatabaseEnv(),
            }
          : {}),
      },
      { status: 500 },
    );
  }
}
