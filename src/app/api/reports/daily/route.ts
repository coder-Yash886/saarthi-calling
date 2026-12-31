import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { isManagerOrAdmin } from "@/lib/rbac";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function toIstDateKey(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return ist.toISOString().slice(0, 10);
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isManagerOrAdmin(user)) {
      return NextResponse.json(
        { error: "Only managers or administrators can view daily reports." },
        { status: 403 },
      );
    }

    const fromParam = req.nextUrl.searchParams.get("from");
    const toParam = req.nextUrl.searchParams.get("to");
    const userId = req.nextUrl.searchParams.get("userId")?.trim() || undefined;

    const now = new Date();
    const defaultFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const fromDate = fromParam ? new Date(fromParam) : defaultFrom;
    const toDate = toParam ? new Date(toParam) : now;

    if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
      return NextResponse.json({ error: "Invalid from/to date range." }, { status: 400 });
    }

    const logs = await prisma.callLog.findMany({
      where: {
        createdAt: { gte: fromDate, lte: toDate },
        ...(userId ? { userId } : {}),
      },
      select: {
        userId: true,
        connected: true,
        disposition: true,
        durationSeconds: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    });

    const byDate = new Map<
      string,
      {
        date: string;
        calls: number;
        connects: number;
        wonCalls: number;
        totalDurationSeconds: number;
      }
    >();

    for (const log of logs) {
      const dateKey = toIstDateKey(log.createdAt);
      const entry = byDate.get(dateKey) ?? {
        date: dateKey,
        calls: 0,
        connects: 0,
        wonCalls: 0,
        totalDurationSeconds: 0,
      };
      entry.calls += 1;
      if (log.connected) entry.connects += 1;
      if (log.disposition === "closed-won") entry.wonCalls += 1;
      entry.totalDurationSeconds += log.durationSeconds;
      byDate.set(dateKey, entry);
    }

    const days = Array.from(byDate.values()).map((d) => ({
      ...d,
      connectRate: d.calls > 0 ? Math.round((d.connects / d.calls) * 100) : 0,
    }));

    return NextResponse.json({ days });
  } catch (err) {
    console.error("GET /api/reports/daily error:", err);
    return NextResponse.json({ error: "Failed to build daily report." }, { status: 500 });
  }
}
