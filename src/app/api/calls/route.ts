import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getCurrentUserFromToken, getSessionTokenFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const token = getSessionTokenFromRequest(req);
  try {
    const user = await getCurrentUserFromToken(token);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const calls = await prisma.callLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        lead: { select: { id: true, code: true, name: true, phone: true } },
      },
    });
    return NextResponse.json({ calls });
  } catch (err) {
    console.error("GET /api/calls error:", err);
    return NextResponse.json({ error: "Failed to fetch call logs." }, { status: 500 });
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
    const disposition = typeof body.disposition === "string" ? body.disposition.trim() : "";
    const durationSeconds = Number.isFinite(Number(body.durationSeconds))
      ? Math.max(0, Number(body.durationSeconds))
      : 0;
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";

    if (!leadIdOrCode || !disposition) {
      return NextResponse.json(
        { error: "leadId and disposition are required." },
        { status: 400 },
      );
    }

    const lead = await prisma.lead.findFirst({
      where: { OR: [{ id: leadIdOrCode }, { code: leadIdOrCode }] },
    });
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const callLog = await prisma.callLog.create({
      data: {
        leadId: lead.id,
        userId: user.id,
        phone: lead.phone,
        durationSeconds,
        disposition,
        notes,
      },
    });

    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        disposition,
        lastContact: "Just now",
        ...(disposition === "closed-won" ? { status: "closed-won" } : {}),
        ...(disposition === "site-visit-scheduled" ? { status: "site-visit" } : {}),
        ...(disposition === "not-reachable" ? { status: "not-reachable" } : {}),
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        calls: { increment: 1 },
        ...(disposition !== "not-reachable" ? { connects: { increment: 1 } } : {}),
      },
    });

    return NextResponse.json({ callLog }, { status: 201 });
  } catch (err) {
    console.error("POST /api/calls error:", err);
    return NextResponse.json({ error: "Failed to log call." }, { status: 500 });
  }
}
