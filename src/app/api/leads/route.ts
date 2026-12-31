import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { generateLeadCode, withUniqueCode } from "@/lib/codes";
import { isManagerOrAdmin, leadScopeWhere } from "@/lib/rbac";
import { validateCsrf } from "@/lib/csrf";
import { normalizePhone, sanitizeText } from "@/lib/phone";
import { isValidLeadStatus } from "@/lib/crm-enums";
import { parsePagination, writeAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const search = req.nextUrl.searchParams.get("search")?.trim() || "";
    const status = req.nextUrl.searchParams.get("status")?.trim() || "";

    if (status && status !== "all" && !isValidLeadStatus(status)) {
      return NextResponse.json({ error: "Invalid lead status filter." }, { status: 400 });
    }

    const normalizedSearchPhone = search ? normalizePhone(search) : null;
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);

    const where = {
      ...leadScopeWhere(user),
      ...(status && status !== "all" ? { status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { phone: { contains: search, mode: "insensitive" as const } },
              ...(normalizedSearchPhone ? [{ phoneNormalized: normalizedSearchPhone }] : []),
              { city: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      typeof prisma.lead.count === "function" ? prisma.lead.count({ where }) : Promise.resolve(0),
    ]);

    const effectiveTotal = total || leads.length;
    return NextResponse.json({
      leads,
      total: effectiveTotal,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(effectiveTotal / limit)),
    });
  } catch (err) {
    console.error("GET /api/leads error:", err);
    return NextResponse.json({ error: "Failed to fetch leads." }, { status: 500 });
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
    const name = sanitizeText(body.name, 100);
    const rawPhone = sanitizeText(body.phone, 24);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const city = sanitizeText(body.city, 80) || "India";
    const status = sanitizeText(body.status, 32) || "new";
    const source = sanitizeText(body.source, 60) || "Website";
    const value = Number.isFinite(Number(body.value)) ? Math.max(0, Number(body.value)) : 0;
    const notes = sanitizeText(body.notes, 2000);

    if (name.length < 2 || !rawPhone) {
      return NextResponse.json({ error: "Valid name and phone are required." }, { status: 400 });
    }

    const phoneNormalized = normalizePhone(rawPhone);
    if (!phoneNormalized) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number or E.164 phone number." },
        { status: 400 },
      );
    }

    if (!isValidLeadStatus(status)) {
      return NextResponse.json({ error: "Invalid lead status." }, { status: 400 });
    }

    const existing = await prisma.lead.findFirst({
      where: { phoneNormalized, deletedAt: null },
      select: { id: true, code: true, name: true },
    });
    if (existing) {
      return NextResponse.json(
        {
          error: `A lead with this phone number already exists (${existing.code}: ${existing.name}).`,
          existingLeadId: existing.id,
        },
        { status: 409 },
      );
    }

    let assignedUserId = user.id;
    let assignedTo = user.name;
    if (typeof body.assignedUserId === "string" && body.assignedUserId.trim()) {
      if (!isManagerOrAdmin(user)) {
        return NextResponse.json(
          { error: "Only managers or admins can assign leads to other users." },
          { status: 403 },
        );
      }
      const assignee = await prisma.user.findUnique({
        where: { id: body.assignedUserId.trim() },
        select: { id: true, name: true, isActive: true },
      });
      if (!assignee || assignee.isActive === false) {
        return NextResponse.json({ error: "Assignee user not found or inactive." }, { status: 400 });
      }
      assignedUserId = assignee.id;
      assignedTo = assignee.name;
    }

    const lead = await withUniqueCode(generateLeadCode, (code) =>
      prisma.lead.create({
        data: {
          code,
          name,
          phone: phoneNormalized,
          phoneNormalized,
          email: email || null,
          city,
          status,
          source,
          value,
          notes,
          assignedTo,
          assignedUserId,
        },
      }),
    );

    await writeAuditLog({
      actorId: user.id,
      action: "CREATE",
      entity: "Lead",
      entityId: lead.id,
      after: { code: lead.code, name: lead.name, status: lead.status, assignedUserId },
    });

    return NextResponse.json({ lead }, { status: 201 });
  } catch (err) {
    console.error("POST /api/leads error:", err);
    return NextResponse.json({ error: "Failed to create lead." }, { status: 500 });
  }
}
