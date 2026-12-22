import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();

    const existing = await prisma.lead.findFirst({
      where: { OR: [{ id }, { code: id }] },
    });
    if (!existing) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const lead = await prisma.lead.update({
      where: { id: existing.id },
      data: {
        ...(typeof body.status === "string" ? { status: body.status } : {}),
        ...(typeof body.disposition === "string" || body.disposition === null
          ? { disposition: body.disposition }
          : {}),
        ...(typeof body.notes === "string" ? { notes: body.notes } : {}),
        ...(typeof body.nextFollowUp === "string" ? { nextFollowUp: body.nextFollowUp } : {}),
        ...(typeof body.lastContact === "string" ? { lastContact: body.lastContact } : {}),
        ...(typeof body.assignedTo === "string" ? { assignedTo: body.assignedTo } : {}),
      },
    });

    return NextResponse.json({ lead });
  } catch (err) {
    console.error("PATCH /api/leads/[id] error:", err);
    return NextResponse.json({ error: "Failed to update lead." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.lead.findFirst({
      where: { OR: [{ id }, { code: id }] },
    });
    if (!existing) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    await prisma.lead.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/leads/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete lead." }, { status: 500 });
  }
}
