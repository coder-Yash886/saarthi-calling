import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { canAccessLead } from "@/lib/rbac";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const lead = await prisma.lead.findFirst({
      where: { OR: [{ id }, { code: id }], deletedAt: null },
    });
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }
    if (!canAccessLead(user, lead)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [callLogs, followUps, auditLogs] = await Promise.all([
      prisma.callLog.findMany({
        where: { leadId: lead.id },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.followUp.findMany({
        where: { leadId: lead.id },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.auditLog.findMany({
        where: { entity: "Lead", entityId: lead.id },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    return NextResponse.json({
      leadId: lead.id,
      callLogs,
      followUps,
      auditLogs,
    });
  } catch (err) {
    console.error("GET /api/leads/[id]/history error:", err);
    return NextResponse.json({ error: "Failed to fetch lead history." }, { status: 500 });
  }
}
