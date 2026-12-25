import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { isManagerOrAdmin } from "@/lib/rbac";
import { validateCsrf } from "@/lib/csrf";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const actor = await getCurrentUserFromRequest(req);
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isManagerOrAdmin(actor)) {
      return NextResponse.json(
        { error: "Only managers or administrators can bulk-assign leads." },
        { status: 403 },
      );
    }

    const body = await req.json();
    const leadIds = Array.isArray(body.leadIds)
      ? body.leadIds.filter((id: unknown): id is string => typeof id === "string" && id.trim().length > 0)
      : [];
    const mode = body.mode === "split" ? "split" : "single";

    if (leadIds.length === 0) {
      return NextResponse.json({ error: "leadIds array is required." }, { status: 400 });
    }

    let targetUsers: { id: string; name: string }[] = [];
    if (mode === "split") {
      const userIds = Array.isArray(body.userIds)
        ? body.userIds.filter((id: unknown): id is string => typeof id === "string" && id.trim().length > 0)
        : [];
      if (userIds.length === 0) {
        return NextResponse.json({ error: "userIds array is required for split mode." }, { status: 400 });
      }
      targetUsers = await prisma.user.findMany({
        where: { id: { in: userIds }, isActive: true },
        select: { id: true, name: true },
      });
    } else {
      const assignedUserId = typeof body.assignedUserId === "string" ? body.assignedUserId.trim() : "";
      if (!assignedUserId) {
        return NextResponse.json({ error: "assignedUserId is required." }, { status: 400 });
      }
      const user = await prisma.user.findUnique({
        where: { id: assignedUserId },
        select: { id: true, name: true, isActive: true },
      });
      if (user && user.isActive !== false) {
        targetUsers = [{ id: user.id, name: user.name }];
      }
    }

    if (targetUsers.length === 0) {
      return NextResponse.json({ error: "No active target users found." }, { status: 400 });
    }

    const updatedCount = await prisma.$transaction(async (tx) => {
      let count = 0;
      for (let i = 0; i < leadIds.length; i++) {
        const assignee = targetUsers[i % targetUsers.length];
        const res = await tx.lead.updateMany({
          where: { id: leadIds[i], deletedAt: null },
          data: {
            assignedUserId: assignee.id,
            assignedTo: assignee.name,
          },
        });
        count += res.count;
      }
      return count;
    });

    await writeAuditLog({
      actorId: actor.id,
      action: "BULK_ASSIGN",
      entity: "Lead",
      entityId: leadIds[0],
      after: {
        mode,
        leadCount: updatedCount,
        assigneeIds: targetUsers.map((u) => u.id),
      },
    });

    return NextResponse.json({ ok: true, updatedCount });
  } catch (err) {
    console.error("POST /api/leads/assign error:", err);
    return NextResponse.json({ error: "Failed to assign leads." }, { status: 500 });
  }
}
