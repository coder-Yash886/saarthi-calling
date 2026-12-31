import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { isAdmin } from "@/lib/rbac";

export async function GET(req?: NextRequest) {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const user = await getCurrentUserFromRequest(req);
    const base = {
      ok: true,
      database: "connected",
      timestamp: new Date().toISOString(),
    };
    if (isAdmin(user)) {
      return NextResponse.json({
        ...base,
        service: "saarthi-calling-backend",
      });
    }
    return NextResponse.json(base);
  } catch (err) {
    console.error("Health check error:", err);
    return NextResponse.json(
      {
        ok: false,
        database: "error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    );
  }
}
