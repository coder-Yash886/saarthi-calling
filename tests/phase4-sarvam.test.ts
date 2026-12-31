import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "crypto";
import { NextRequest } from "next/server";

const mockUserFindUnique = vi.fn();
const mockLeadFindFirst = vi.fn();
const mockDndFindUnique = vi.fn();
const mockConsentFindFirst = vi.fn();
const mockCallTranscriptFindUnique = vi.fn();
const mockCallTranscriptCreate = vi.fn();
const mockCallLogCreate = vi.fn();

vi.mock("@/lib/prisma", () => {
  const client = {
    user: { findUnique: (...args: unknown[]) => mockUserFindUnique(...args) },
    lead: { findFirst: (...args: unknown[]) => mockLeadFindFirst(...args) },
    dndPreference: { findUnique: (...args: unknown[]) => mockDndFindUnique(...args) },
    consent: { findFirst: (...args: unknown[]) => mockConsentFindFirst(...args) },
    callTranscript: {
      findUnique: (...args: unknown[]) => mockCallTranscriptFindUnique(...args),
      create: (...args: unknown[]) => mockCallTranscriptCreate(...args),
    },
    callLog: { create: (...args: unknown[]) => mockCallLogCreate(...args) },
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) => cb(client),
  };
  return { prisma: client };
});

import { signSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { isWithinTraiCallingWindow, verifySarvamWebhookSignature } from "@/lib/sarvam";
import { POST as sarvamCallPOST } from "@/app/api/sarvam/call/route";
import { POST as sarvamWebhookPOST } from "@/app/api/sarvam/webhook/route";

describe("Phase 4 Sarvam AI & TRAI Compliance", () => {
  let managerToken: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    process.env.JWT_ACCESS_SECRET = "test-secret-key-at-least-32-chars-long";
    process.env.SARVAM_WEBHOOK_SECRET = "sarvam-webhook-secret-test";
    managerToken = await signSessionToken({
      sub: "usr_mgr",
      email: "mgr@example.com",
      name: "Manager",
      role: "MANAGER",
      sessionVersion: 1,
    });
  });

  it("F013: enforces TRAI 10:00-21:00 IST calling window", () => {
    expect(isWithinTraiCallingWindow(new Date("2026-12-25T10:00:00+05:30"))).toBe(true);
    expect(isWithinTraiCallingWindow(new Date("2026-12-25T20:59:59+05:30"))).toBe(true);
    expect(isWithinTraiCallingWindow(new Date("2026-12-25T21:00:00+05:30"))).toBe(false);
    expect(isWithinTraiCallingWindow(new Date("2026-12-25T09:59:59+05:30"))).toBe(false);
  });

  it("F013: blocks Sarvam outbound call when number is on DND list", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25T14:00:00+05:30"));
    try {
      mockUserFindUnique.mockResolvedValueOnce({
        id: "usr_mgr",
        name: "Manager",
        email: "mgr@example.com",
        role: "MANAGER",
        isActive: true,
        sessionVersion: 1,
      });
      mockLeadFindFirst.mockResolvedValueOnce({
        id: "lead_1",
        phone: "+919876543210",
        phoneNormalized: "+919876543210",
        deletedAt: null,
      });
      mockDndFindUnique.mockResolvedValueOnce({ id: "dnd_1", phoneNormalized: "+919876543210" });

      const res = await sarvamCallPOST(
        new NextRequest("http://localhost:3000/api/sarvam/call", {
          method: "POST",
          headers: { cookie: `${SESSION_COOKIE_NAME}=${managerToken}` },
          body: JSON.stringify({ leadId: "lead_1" }),
        }),
      );
      expect(res.status).toBe(403);
      expect((await res.json()).error).toContain("DND");
    } finally {
      vi.useRealTimers();
    }
  });

  it("F012: rejects invalid HMAC signature and processes valid Sarvam webhook idempotently", async () => {
    const body = JSON.stringify({
      callId: "srv_123",
      status: "completed",
      durationSeconds: 95,
      transcript: "Namaste, I am calling from Karya Saarthi.",
      leadId: "lead_1",
      phone: "+919876543210",
    });

    expect(verifySarvamWebhookSignature(body, "bad-sig")).toBe(false);

    const badRes = await sarvamWebhookPOST(
      new NextRequest("http://localhost:3000/api/sarvam/webhook", {
        method: "POST",
        headers: { "x-sarvam-signature": "bad-sig" },
        body,
      }),
    );
    expect(badRes.status).toBe(401);

    const validSig = crypto
      .createHmac("sha256", "sarvam-webhook-secret-test")
      .update(body)
      .digest("hex");

    mockCallTranscriptFindUnique.mockResolvedValueOnce(null);
    mockCallLogCreate.mockResolvedValueOnce({ id: "call_srv_1" });
    mockCallTranscriptCreate.mockResolvedValueOnce({ id: "tr_1" });

    const okRes = await sarvamWebhookPOST(
      new NextRequest("http://localhost:3000/api/sarvam/webhook", {
        method: "POST",
        headers: { "x-sarvam-signature": validSig },
        body,
      }),
    );
    expect(okRes.status).toBe(200);
    expect(mockCallTranscriptCreate).toHaveBeenCalledTimes(1);
  });
});
