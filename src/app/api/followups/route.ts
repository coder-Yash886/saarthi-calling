import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { generateFollowUpCode, withUniqueCode } from "@/lib/codes";
import { canAccessLead, canAccessRecord, isManagerOrAdmin } from "@/lib/rbac";
import { validateCsrf } from "@/lib/csrf";
import {
  classifyFollowUpBucket,
  formatIstDateTime,
  parseDueAtInput,
} from "@/lib/ist-date";
import { sanitizeText } from "@/lib/phone";
import { parsePagination } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const status = req.nextUrl.searchParams.get("status")?.trim();
    const bucketFilter = req.nextUrl.searchParams.get("bucket")?.trim();
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const where = {
      ...(isManagerOrAdmin(user) ? {} : { userId: user.id }),
      ...(status ? { status } : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.followUp.findMany({
        where,
        orderBy: [{ dueAtDt: "asc" }, { createdAt: "desc" }],
        skip,
        take: limit,
      }),
      typeof prisma.followUp.count === "function"
        ? prisma.followUp.count({ where })
        : Promise.resolve(0),
    ]);

    const now = new Date();
    const followUps = rows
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
      .filter((fu) => (!bucketFilter ? true : fu.bucket === bucketFilter));

    const effectiveTotal = total || followUps.length;
    return NextResponse.json({
      followUps,
      total: effectiveTotal,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(effectiveTotal / limit)),
    });
  } catch (err) {
    console.error("GET /api/followups error:", err);
    return NextResponse.json({ error: "Failed to fetch follow-ups." }, { status: 500 });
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
    const type = typeof body.type === "string" && ["call", "whatsapp", "visit"].includes(body.type.trim())
      ? body.type.trim()
      : "call";
    const parsedDueAt = parseDueAtInput(body.dueAt);
    const template = body.template ? sanitizeText(body.template, 500) : null;

    if (!leadIdOrCode) {
      return NextResponse.json({ error: "leadId is required." }, { status: 400 });
    }
    if (!parsedDueAt) {
      return NextResponse.json(
        { error: "A valid ISO date and time is required for dueAt." },
        { status: 400 },
      );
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

    const formattedDue = formatIstDateTime(parsedDueAt);

    const followUp = await withUniqueCode(generateFollowUpCode, (code) =>
      prisma.followUp.create({
        data: {
          code,
          leadId: lead.id,
          leadName: lead.name,
          phone: lead.phone,
          type,
          dueAt: formattedDue,
          dueAtDt: parsedDueAt,
          needsDate: false,
          status: "pending",
          template,
          userId: user.id,
        },
      }),
    );

    return NextResponse.json(
      {
        followUp: {
          ...followUp,
          dueAtIso: parsedDueAt.toISOString(),
          bucket: classifyFollowUpBucket(parsedDueAt, followUp.status, false),
        },
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/followups error:", err);
    return NextResponse.json({ error: "Failed to create follow-up." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const id = typeof body.id === "string" ? body.id.trim() : "";
    const status = typeof body.status === "string" ? body.status.trim() : "";
    const hasDueAt = typeof body.dueAt === "string" && body.dueAt.trim().length > 0;
    const parsedDueAt = hasDueAt ? parseDueAtInput(body.dueAt) : null;

    if (!id) {
      return NextResponse.json({ error: "Follow-up id is required." }, { status: 400 });
    }
    if (status && !["pending", "done"].includes(status)) {
      return NextResponse.json({ error: "Status must be pending or done." }, { status: 400 });
    }
    if (hasDueAt && !parsedDueAt) {
      return NextResponse.json({ error: "Invalid dueAt datetime." }, { status: 400 });
    }
    if (!status && !parsedDueAt) {
      return NextResponse.json({ error: "Provide status or dueAt to update." }, { status: 400 });
    }

    const existing = await prisma.followUp.findFirst({
      where: { OR: [{ id }, { code: id }] },
    });
    if (!existing) {
      return NextResponse.json({ error: "Follow-up not found." }, { status: 404 });
    }
    if (!canAccessRecord(user, existing.userId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const followUp = await prisma.followUp.update({
      where: { id: existing.id },
      data: {
        ...(status ? { status } : {}),
        ...(parsedDueAt
          ? {
              dueAt: formatIstDateTime(parsedDueAt),
              dueAtDt: parsedDueAt,
              needsDate: false,
            }
          : {}),
      },
    });

    return NextResponse.json({ followUp });
  } catch (err) {
    console.error("PATCH /api/followups error:", err);
    return NextResponse.json({ error: "Failed to update follow-up." }, { status: 500 });
  }
}
