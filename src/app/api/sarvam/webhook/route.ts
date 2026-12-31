import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  mapSarvamStatusToDisposition,
  verifySarvamWebhookSignature,
} from "@/lib/sarvam";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const sig = req.headers.get("x-sarvam-signature");

    if (!verifySarvamWebhookSignature(rawBody, sig)) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
    }

    const payload = JSON.parse(rawBody) as {
      callId?: string;
      status?: string;
      durationSeconds?: number;
      transcript?: string;
      language?: string;
      aiDisclosed?: boolean;
      recordingConsent?: boolean;
      leadId?: string;
      phone?: string;
    };

    const sarvamCallId = typeof payload.callId === "string" ? payload.callId.trim() : "";
    if (!sarvamCallId) {
      return NextResponse.json({ error: "callId is required." }, { status: 400 });
    }

    const existingTranscript = await prisma.callTranscript.findUnique({
      where: { sarvamCallId },
    });
    if (existingTranscript) {
      return NextResponse.json({ ok: true, idempotent: true });
    }

    const { disposition, connected } = mapSarvamStatusToDisposition(payload.status || "failed");
    const durationSeconds = Number.isFinite(Number(payload.durationSeconds))
      ? Math.max(0, Math.round(Number(payload.durationSeconds)))
      : 0;

    if (!payload.leadId) {
      return NextResponse.json({ error: "leadId is required in webhook metadata." }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      const callLog = await tx.callLog.create({
        data: {
          leadId: payload.leadId as string,
          phone: payload.phone || "",
          durationSeconds,
          disposition,
          connected,
          notes: payload.transcript ? payload.transcript.slice(0, 2000) : "Sarvam AI call",
        },
      });

      await tx.callTranscript.create({
        data: {
          callLogId: callLog.id,
          sarvamCallId,
          transcript: payload.transcript || "",
          language: payload.language || "hi-IN",
          durationSeconds,
          aiDisclosed: payload.aiDisclosed ?? true,
          recordingConsent: payload.recordingConsent ?? false,
        },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/sarvam/webhook error:", err);
    return NextResponse.json({ error: "Failed to process webhook." }, { status: 500 });
  }
}
