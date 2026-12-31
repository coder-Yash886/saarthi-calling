import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { isManagerOrAdmin } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const fromParam = req.nextUrl.searchParams.get("from");
    const toParam = req.nextUrl.searchParams.get("to");
    const fromDate = fromParam ? new Date(fromParam) : null;
    const toDate = toParam ? new Date(toParam) : null;

    const dateFilter =
      fromDate || toDate
        ? {
            createdAt: {
              ...(fromDate && !Number.isNaN(fromDate.getTime()) ? { gte: fromDate } : {}),
              ...(toDate && !Number.isNaN(toDate.getTime()) ? { lte: toDate } : {}),
            },
          }
        : undefined;

    const members = await prisma.user.findMany({
      where: isManagerOrAdmin(user)
        ? { role: { not: "ADMIN" }, isActive: true }
        : { id: user.id, isActive: true },
      select: {
        id: true,
        name: true,
        role: true,
        calls: true,
        connects: true,
        conversion: true,
        avatar: true,
        callLogs: {
          where: dateFilter,
          select: {
            connected: true,
            disposition: true,
          },
        },
      },
      orderBy: { calls: "desc" },
    });

    const membersWithStats = members.map((member) => {
      const logs = Array.isArray(member.callLogs) ? member.callLogs : [];
      const hasLogs = logs.length > 0 || Boolean(dateFilter);
      const calls = hasLogs ? logs.length : member.calls ?? 0;
      const connects = hasLogs
        ? logs.filter((l) => l.connected).length
        : member.connects ?? 0;
      const wonCalls = logs.filter((l) => l.disposition === "closed-won").length;
      const connectRate = calls > 0 ? Math.round((connects / calls) * 100) : 0;
      const conversionRate =
        hasLogs && calls > 0
          ? Math.round((wonCalls / calls) * 100)
          : member.conversion ?? 0;

      return {
        id: member.id,
        name: member.name,
        role: member.role,
        avatar: member.avatar,
        calls,
        connects,
        connectRate,
        wonCalls,
        conversion: conversionRate,
      };
    });

    return NextResponse.json({ members: membersWithStats });
  } catch (err) {
    console.error("GET /api/team error:", err);
    return NextResponse.json({ error: "Failed to fetch team analytics." }, { status: 500 });
  }
}
