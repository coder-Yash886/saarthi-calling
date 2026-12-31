import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockUserFindUnique = vi.fn();
const mockUserUpdate = vi.fn();
const mockLeadFindFirst = vi.fn();
const mockLeadCreate = vi.fn();
const mockLeadUpdate = vi.fn();
const mockCallLogFindUnique = vi.fn();
const mockCallLogCreate = vi.fn();
const mockFollowUpCreate = vi.fn();

vi.mock("@/lib/prisma", () => {
  const client = {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      update: (...args: unknown[]) => mockUserUpdate(...args),
    },
    lead: {
      findFirst: (...args: unknown[]) => mockLeadFindFirst(...args),
      create: (...args: unknown[]) => mockLeadCreate(...args),
      update: (...args: unknown[]) => mockLeadUpdate(...args),
    },
    callLog: {
      findUnique: (...args: unknown[]) => mockCallLogFindUnique(...args),
      create: (...args: unknown[]) => mockCallLogCreate(...args),
    },
    followUp: {
      create: (...args: unknown[]) => mockFollowUpCreate(...args),
    },
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) => cb(client),
  };
  return { prisma: client };
});

import { signSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { classifyFollowUpBucket, parseDueAtInput } from "@/lib/ist-date";
import { POST as leadsPOST } from "@/app/api/leads/route";
import { POST as callsPOST } from "@/app/api/calls/route";
import { POST as followUpsPOST } from "@/app/api/followups/route";

describe("Phase 1 Data Integrity & Validation", () => {
  let callerToken: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    process.env.JWT_ACCESS_SECRET = "test-secret-key-at-least-32-chars-long";
    callerToken = await signSessionToken({
      sub: "usr_1",
      email: "caller@example.com",
      name: "Caller One",
      role: "TELECALLER",
      sessionVersion: 1,
    });
    mockUserFindUnique.mockResolvedValue({
      id: "usr_1",
      name: "Caller One",
      email: "caller@example.com",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
    });
  });

  it("N06: normalizes three formats of one Indian number to +91XXXXXXXXXX and rejects duplicates", async () => {
    expect(normalizePhone("9876543210")).toBe("+919876543210");
    expect(normalizePhone("098765 43210")).toBe("+919876543210");
    expect(normalizePhone("+91 98765-43210")).toBe("+919876543210");
    expect(normalizePhone("+447911123456")).toBe("+447911123456");
    expect(normalizePhone("not-a-phone")).toBeNull();

    // Duplicate phone returns 409
    mockLeadFindFirst.mockResolvedValueOnce({ id: "lead_existing", code: "L-1001", name: "Existing" });
    const dupRes = await leadsPOST(
      new NextRequest("http://localhost:3000/api/leads", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${callerToken}` },
        body: JSON.stringify({ name: "Dup Lead", phone: "09876543210" }),
      }),
    );
    expect(dupRes.status).toBe(409);
  });

  it("F007: rejects invalid lead status with 400", async () => {
    const res = await leadsPOST(
      new NextRequest("http://localhost:3000/api/leads", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${callerToken}` },
        body: JSON.stringify({ name: "Test Lead", phone: "9876543210", status: "bogus" }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("N05 & F008: classifies yesterday, today, tomorrow, midnight boundary in Asia/Kolkata", () => {
    // Now: 2026-12-25 12:00:00 IST (06:30:00 UTC)
    const now = new Date("2026-12-25T12:00:00+05:30");
    expect(classifyFollowUpBucket(new Date("2026-12-24T23:59:59+05:30"), "pending", false, now)).toBe("overdue");
    expect(classifyFollowUpBucket(new Date("2026-12-25T00:00:00+05:30"), "pending", false, now)).toBe("today");
    expect(classifyFollowUpBucket(new Date("2026-12-25T23:59:59+05:30"), "pending", false, now)).toBe("today");
    expect(classifyFollowUpBucket(new Date("2026-12-26T00:00:00+05:30"), "pending", false, now)).toBe("upcoming");
    expect(classifyFollowUpBucket(null, "pending", true, now)).toBe("needs_date");
    expect(parseDueAtInput("Tomorrow 10:00 AM")).toBeNull();
  });

  it("N05: POST /api/followups rejects unparseable free-text dueAt", async () => {
    const res = await followUpsPOST(
      new NextRequest("http://localhost:3000/api/followups", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${callerToken}` },
        body: JSON.stringify({ leadId: "lead_1", type: "call", dueAt: "Tomorrow 10:00 AM" }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("N09: busy call increments calls but NOT connects; idempotencyKey prevents duplicate rows", async () => {
    mockCallLogFindUnique.mockResolvedValueOnce(null);
    mockLeadFindFirst.mockResolvedValueOnce({
      id: "lead_1",
      phone: "+919876543210",
      assignedUserId: "usr_1",
      deletedAt: null,
    });
    mockCallLogCreate.mockResolvedValueOnce({ id: "call_busy", disposition: "busy", connected: false });
    mockLeadUpdate.mockResolvedValueOnce({});
    mockUserUpdate.mockResolvedValueOnce({});

    const busyRes = await callsPOST(
      new NextRequest("http://localhost:3000/api/calls", {
        method: "POST",
        headers: {
          cookie: `${SESSION_COOKIE_NAME}=${callerToken}`,
          "idempotency-key": "idem-123",
        },
        body: JSON.stringify({ leadId: "lead_1", disposition: "busy", durationSeconds: 12 }),
      }),
    );
    expect(busyRes.status).toBe(201);
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { calls: { increment: 1 } },
      }),
    );

    // Double-click with same idempotency-key returns existing row without creating a second call
    mockCallLogFindUnique.mockResolvedValueOnce({ id: "call_busy", disposition: "busy", connected: false });
    const dupRes = await callsPOST(
      new NextRequest("http://localhost:3000/api/calls", {
        method: "POST",
        headers: {
          cookie: `${SESSION_COOKIE_NAME}=${callerToken}`,
          "idempotency-key": "idem-123",
        },
        body: JSON.stringify({ leadId: "lead_1", disposition: "busy", durationSeconds: 12 }),
      }),
    );
    expect(dupRes.status).toBe(200);
    expect((await dupRes.json()).duplicate).toBe(true);
    expect(mockCallLogCreate).toHaveBeenCalledTimes(1);
  });
});
