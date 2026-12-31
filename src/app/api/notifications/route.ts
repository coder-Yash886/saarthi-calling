import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { classifyFollowUpBucket, parseDueAtInput } from "@/lib/ist-date";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const followUps = await prisma.followUp.findMany({
      where: {
        userId: user.id,
        status: { not: "done" },
      },
      orderBy: [{ dueAtDt: "asc" }, { createdAt: "desc" }],
      take: 100,
    });

    const now = new Date();
    const dueAndOverdue = followUps
      .map((fu) => {
        const parsedLegacy = !fu.dueAtDt && fu.dueAt ? parseDueAtInput(fu.dueAt) : null;
        const effectiveDue = fu.dueAtDt ?? parsedLegacy;
        const bucket = classifyFollowUpBucket(effectiveDue, fu.status, fu.needsDate, now);
        return {
          ...fu,
          dueAtIso: effectiveDue ? effectiveDue.toISOString() : null,
          bucket,
        };
      })
      .filter((fu) => fu.bucket === "today" || fu.bucket === "overdue");

    return NextResponse.json({
      count: dueAndOverdue.length,
      notifications: dueAndOverdue,
    });
  } catch (err) {
    console.error("GET /api/notifications error:", err);
    return NextResponse.json({ error: "Failed to fetch notifications." }, { status: 500 });
  }
}
