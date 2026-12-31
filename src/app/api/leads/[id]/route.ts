import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { canAccessLead, isAdmin, isManagerOrAdmin } from "@/lib/rbac";
import { validateCsrf } from "@/lib/csrf";
import { isValidLeadStatus } from "@/lib/crm-enums";
import { normalizePhone, sanitizeText } from "@/lib/phone";
import { formatIstDateTime, parseDueAtInput } from "@/lib/ist-date";
import { writeAuditLog } from "@/lib/audit";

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
    const existing = await prisma.lead.findFirst({
      where: { OR: [{ id }, { code: id }], deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }
    if (!canAccessLead(user, existing)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ lead: existing });
  } catch (err) {
    console.error("GET /api/leads/[id] error:", err);
    return NextResponse.json({ error: "Failed to fetch lead." }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();

    const existing = await prisma.lead.findFirst({
      where: { OR: [{ id }, { code: id }], deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }
    if (!canAccessLead(user, existing)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // F015: Optimistic concurrency check via If-Match or expectedUpdatedAt
    const expectedUpdatedAt =
      req.headers.get("if-match")?.replace(/^"|"$/g, "") ||
      (typeof body.expectedUpdatedAt === "string" ? body.expectedUpdatedAt.trim() : "");
    if (
      expectedUpdatedAt &&
      existing.updatedAt &&
      existing.updatedAt.toISOString() !== expectedUpdatedAt
    ) {
      return NextResponse.json(
        { error: "Lead was modified by another user. Please refresh and try again." },
        { status: 409 },
      );
    }

    if (typeof body.status === "string" && !isValidLeadStatus(body.status)) {
      return NextResponse.json({ error: "Invalid lead status." }, { status: 400 });
    }

    // N10: Reassign by assignedUserId (manager/admin only); derive assignedTo from DB
    let reassignmentData: { assignedUserId: string; assignedTo: string } | undefined;
    if (typeof body.assignedUserId === "string" && body.assignedUserId.trim()) {
      if (!isManagerOrAdmin(user)) {
        return NextResponse.json(
          { error: "Only managers or administrators can reassign leads." },
          { status: 403 },
        );
      }
      const targetUser = await prisma.user.findUnique({
        where: { id: body.assignedUserId.trim() },
        select: { id: true, name: true, isActive: true },
      });
      if (!targetUser || targetUser.isActive === false) {
        return NextResponse.json(
          { error: "Target user not found or inactive." },
          { status: 400 },
        );
      }
      reassignmentData = {
        assignedUserId: targetUser.id,
        assignedTo: targetUser.name,
      };
    }

    let phoneNormalized: string | undefined;
    if (typeof body.phone === "string") {
      const normalized = normalizePhone(body.phone);
      if (!normalized) {
        return NextResponse.json({ error: "Invalid phone number." }, { status: 400 });
      }
      if (normalized !== existing.phoneNormalized) {
        const dup = await prisma.lead.findFirst({
          where: { phoneNormalized: normalized, deletedAt: null, id: { not: existing.id } },
          select: { id: true },
        });
        if (dup) {
          return NextResponse.json(
            { error: "Another lead already uses this phone number." },
            { status: 409 },
          );
        }
      }
      phoneNormalized = normalized;
    }

    const parsedNextFollowUp =
      typeof body.nextFollowUp === "string" ? parseDueAtInput(body.nextFollowUp) : null;
    const parsedLastContact =
      typeof body.lastContact === "string" ? parseDueAtInput(body.lastContact) : null;

    const lead = await prisma.lead.update({
      where: { id: existing.id },
      data: {
        ...(typeof body.name === "string" && body.name.trim().length >= 2
          ? { name: sanitizeText(body.name, 100) }
          : {}),
        ...(phoneNormalized ? { phone: phoneNormalized, phoneNormalized } : {}),
        ...(typeof body.email === "string"
          ? { email: sanitizeText(body.email, 160).toLowerCase() || null }
          : {}),
        ...(typeof body.city === "string" ? { city: sanitizeText(body.city, 80) } : {}),
        ...(typeof body.source === "string" ? { source: sanitizeText(body.source, 60) } : {}),
        ...(Number.isFinite(Number(body.value))
          ? { value: Math.max(0, Number(body.value)) }
          : {}),
        ...(typeof body.status === "string" ? { status: body.status } : {}),
        ...(typeof body.disposition === "string" || body.disposition === null
          ? { disposition: body.disposition }
          : {}),
        ...(typeof body.notes === "string" ? { notes: sanitizeText(body.notes, 2000) } : {}),
        ...(reassignmentData ?? {}),
        ...(typeof body.nextFollowUp === "string"
          ? {
              nextFollowUp: parsedNextFollowUp
                ? formatIstDateTime(parsedNextFollowUp)
                : sanitizeText(body.nextFollowUp, 80),
              ...(parsedNextFollowUp ? { nextFollowUpAt: parsedNextFollowUp } : {}),
            }
          : {}),
        ...(typeof body.lastContact === "string"
          ? {
              lastContact: parsedLastContact
                ? formatIstDateTime(parsedLastContact)
                : sanitizeText(body.lastContact, 80),
              ...(parsedLastContact ? { lastContactAt: parsedLastContact } : {}),
            }
          : {}),
      },
    });

    await writeAuditLog({
      actorId: user.id,
      action: reassignmentData ? "REASSIGN" : "UPDATE",
      entity: "Lead",
      entityId: existing.id,
      before: {
        status: existing.status,
        assignedUserId: existing.assignedUserId,
        assignedTo: existing.assignedTo,
      },
      after: {
        status: lead.status,
        assignedUserId: lead.assignedUserId,
        assignedTo: lead.assignedTo,
      },
    });

    return NextResponse.json({ lead });
  } catch (err) {
    console.error("PATCH /api/leads/[id] error:", err);
    return NextResponse.json({ error: "Failed to update lead." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdmin(user)) {
      return NextResponse.json({ error: "Only administrators can delete leads." }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.lead.findFirst({
      where: { OR: [{ id }, { code: id }], deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    await prisma.lead.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });

    await writeAuditLog({
      actorId: user.id,
      action: "DELETE",
      entity: "Lead",
      entityId: existing.id,
      before: { code: existing.code, name: existing.name },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/leads/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete lead." }, { status: 500 });
  }
}
