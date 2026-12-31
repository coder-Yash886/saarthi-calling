import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { canAccessLead, isManagerOrAdmin } from "@/lib/rbac";
import { validateCsrf } from "@/lib/csrf";
import { getDispositionMeta } from "@/lib/crm-enums";
import { formatIstDateTime } from "@/lib/ist-date";
import { sanitizeText } from "@/lib/phone";
import { parsePagination } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const where = isManagerOrAdmin(user) ? undefined : { userId: user.id };

    const [calls, total] = await Promise.all([
      prisma.callLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          lead: { select: { id: true, code: true, name: true, phone: true } },
        },
      }),
      typeof prisma.callLog.count === "function"
        ? prisma.callLog.count({ where })
        : Promise.resolve(0),
    ]);

    const effectiveTotal = total || calls.length;
    return NextResponse.json({
      calls,
      total: effectiveTotal,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(effectiveTotal / limit)),
    });
  } catch (err) {
    console.error("GET /api/calls error:", err);
    return NextResponse.json({ error: "Failed to fetch call logs." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const leadIdOrCode = typeof body.leadId === "string" ? body.leadId.trim() : "";
    const disposition = typeof body.disposition === "string" ? body.disposition.trim() : "";
    const durationSeconds = Number.isFinite(Number(body.durationSeconds))
      ? Math.max(0, Math.round(Number(body.durationSeconds)))
      : 0;
    const notes = sanitizeText(body.notes, 2000);
    const idempotencyKeyRaw =
      req.headers.get("idempotency-key") ||
      (typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "");
    const idempotencyKey = idempotencyKeyRaw ? idempotencyKeyRaw.slice(0, 128) : null;

    if (!leadIdOrCode || !disposition) {
      return NextResponse.json(
        { error: "leadId and disposition are required." },
        { status: 400 },
      );
    }

    const meta = getDispositionMeta(disposition);
    if (!meta) {
      return NextResponse.json(
        { error: "Invalid call disposition." },
        { status: 400 },
      );
    }

    if (idempotencyKey) {
      const existingCall = await prisma.callLog.findUnique({
        where: { idempotencyKey },
      });
      if (existingCall) {
        return NextResponse.json({ callLog: existingCall, duplicate: true }, { status: 200 });
      }
    }

    const lead = await prisma.lead.findFirst({
      where: { OR: [{ id: leadIdOrCode }, { code: leadIdOrCode }], deletedAt: null },
    });
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }
    if (!canAccessLead(user, lead)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const now = new Date();
    const formattedNow = formatIstDateTime(now);

    const callLog = await prisma.$transaction(async (tx) => {
      const created = await tx.callLog.create({
        data: {
          leadId: lead.id,
          userId: user.id,
          phone: lead.phone,
          durationSeconds,
          disposition,
          connected: meta.connected,
          idempotencyKey,
          notes,
        },
      });

      await tx.lead.update({
        where: { id: lead.id },
        data: {
          disposition,
          lastContact: formattedNow,
          lastContactAt: now,
          ...(meta.leadStatus ? { status: meta.leadStatus } : {}),
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: {
          calls: { increment: 1 },
          ...(meta.connected ? { connects: { increment: 1 } } : {}),
        },
      });

      return created;
    });

    return NextResponse.json({ callLog }, { status: 201 });
  } catch (err) {
    console.error("POST /api/calls error:", err);
    return NextResponse.json({ error: "Failed to log call." }, { status: 500 });
  }
}
