import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { isManagerOrAdmin } from "@/lib/rbac";
import { validateCsrf } from "@/lib/csrf";
import { getSarvamConfig, isWithinTraiCallingWindow } from "@/lib/sarvam";
import { normalizePhone } from "@/lib/phone";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isManagerOrAdmin(user)) {
      return NextResponse.json(
        { error: "Only managers or administrators can trigger AI voice calls." },
        { status: 403 },
      );
    }

    if (!isWithinTraiCallingWindow()) {
      return NextResponse.json(
        { error: "Outbound AI calling is only permitted between 10:00 and 21:00 IST (TRAI window)." },
        { status: 403 },
      );
    }

    const body = await req.json();
    const leadId = typeof body.leadId === "string" ? body.leadId.trim() : "";
    const language = typeof body.language === "string" && body.language.trim() ? body.language.trim() : "hi-IN";
    if (!leadId) {
      return NextResponse.json({ error: "leadId is required." }, { status: 400 });
    }

    const lead = await prisma.lead.findFirst({
      where: { OR: [{ id: leadId }, { code: leadId }], deletedAt: null },
    });
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const phoneNorm = lead.phoneNormalized || normalizePhone(lead.phone);
    if (phoneNorm) {
      const dnd = await prisma.dndPreference.findUnique({
        where: { phoneNormalized: phoneNorm },
      });
      if (dnd) {
        return NextResponse.json(
          { error: "Number is on the DND suppression list." },
          { status: 403 },
        );
      }
    }

    const now = new Date();
    const activeConsent = await prisma.consent.findFirst({
      where: {
        leadId: lead.id,
        OR: [{ expiryAt: null }, { expiryAt: { gt: now } }],
      },
    });
    if (!activeConsent) {
      return NextResponse.json(
        { error: "Active calling consent is required before placing an AI voice call." },
        { status: 403 },
      );
    }

    const config = getSarvamConfig();
    if (!config.isConfigured) {
      return NextResponse.json(
        { error: "Sarvam AI is not configured (SARVAM_API_KEY missing)." },
        { status: 503 },
      );
    }

    const sarvamRes = await fetch(`${config.baseUrl}/calls/outbound`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        to: phoneNorm || lead.phone,
        language,
        metadata: { leadId: lead.id, initiatedBy: user.id },
      }),
    });

    if (!sarvamRes.ok) {
      return NextResponse.json(
        { error: "Sarvam AI outbound call request failed." },
        { status: 502 },
      );
    }

    const sarvamData = (await sarvamRes.json()) as { callId?: string; id?: string };
    const sarvamCallId = sarvamData.callId || sarvamData.id || `sarvam_${Date.now()}`;

    const callLog = await prisma.callLog.create({
      data: {
        leadId: lead.id,
        userId: user.id,
        phone: phoneNorm || lead.phone,
        disposition: "answered",
        connected: false,
        notes: `Sarvam AI call initiated (${sarvamCallId}, ${language})`,
      },
    });

    await writeAuditLog({
      actorId: user.id,
      action: "SARVAM_CALL",
      entity: "Lead",
      entityId: lead.id,
      after: { sarvamCallId, callLogId: callLog.id, language },
    });

    return NextResponse.json({ sarvamCallId, callLog }, { status: 201 });
  } catch (err) {
    console.error("POST /api/sarvam/call error:", err);
    return NextResponse.json({ error: "Failed to initiate Sarvam call." }, { status: 500 });
  }
}
