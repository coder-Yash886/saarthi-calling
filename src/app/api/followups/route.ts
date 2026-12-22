import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getCurrentUserFromToken, getSessionTokenFromRequest } from "@/lib/auth";
import { generateFollowUpCode, withUniqueCode } from "@/lib/codes";

export async function GET(req: NextRequest) {
  const token = getSessionTokenFromRequest(req);
  try {
    const user = await getCurrentUserFromToken(token);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const status = req.nextUrl.searchParams.get("status")?.trim();
    const followUps = await prisma.followUp.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ followUps });
  } catch (err) {
    console.error("GET /api/followups error:", err);
    return NextResponse.json({ error: "Failed to fetch follow-ups." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const leadIdOrCode = typeof body.leadId === "string" ? body.leadId.trim() : "";
    const type = typeof body.type === "string" && body.type.trim() ? body.type.trim() : "call";
    const dueAt = typeof body.dueAt === "string" && body.dueAt.trim() ? body.dueAt.trim() : "Tomorrow 10:00 AM";
    const template = typeof body.template === "string" ? body.template.trim() : null;

    const lead = await prisma.lead.findFirst({
      where: { OR: [{ id: leadIdOrCode }, { code: leadIdOrCode }] },
    });
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const followUp = await withUniqueCode(generateFollowUpCode, (code) =>
      prisma.followUp.create({
        data: {
          code,
          leadId: lead.id,
          leadName: lead.name,
          phone: lead.phone,
          type,
          dueAt,
          status: "pending",
          template,
          userId: user.id,
        },
      }),
    );

    return NextResponse.json({ followUp }, { status: 201 });
  } catch (err) {
    console.error("POST /api/followups error:", err);
    return NextResponse.json({ error: "Failed to create follow-up." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const id = typeof body.id === "string" ? body.id.trim() : "";
    const status = typeof body.status === "string" ? body.status.trim() : "";

    if (!id || !["pending", "overdue", "done"].includes(status)) {
      return NextResponse.json({ error: "Valid id and status are required." }, { status: 400 });
    }

    const existing = await prisma.followUp.findFirst({
      where: { OR: [{ id }, { code: id }] },
    });
    if (!existing) {
      return NextResponse.json({ error: "Follow-up not found." }, { status: 404 });
    }

    const followUp = await prisma.followUp.update({
      where: { id: existing.id },
      data: { status },
    });

    return NextResponse.json({ followUp });
  } catch (err) {
    console.error("PATCH /api/followups error:", err);
    return NextResponse.json({ error: "Failed to update follow-up." }, { status: 500 });
  }
}
