import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockUserFindUnique = vi.fn();
const mockUserFindMany = vi.fn();
const mockUserCreate = vi.fn();
const mockUserUpdate = vi.fn();
const mockLeadFindFirst = vi.fn();
const mockLeadFindMany = vi.fn();
const mockLeadCount = vi.fn();
const mockLeadCreate = vi.fn();
const mockLeadUpdate = vi.fn();
const mockLeadUpdateMany = vi.fn();
const mockFollowUpFindMany = vi.fn();
const mockImportBatchCreate = vi.fn();
const mockAuditLogCreate = vi.fn();

vi.mock("@/lib/prisma", () => {
  const client = {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      findMany: (...args: unknown[]) => mockUserFindMany(...args),
      create: (...args: unknown[]) => mockUserCreate(...args),
      update: (...args: unknown[]) => mockUserUpdate(...args),
    },
    lead: {
      findFirst: (...args: unknown[]) => mockLeadFindFirst(...args),
      findMany: (...args: unknown[]) => mockLeadFindMany(...args),
      count: (...args: unknown[]) => mockLeadCount(...args),
      create: (...args: unknown[]) => mockLeadCreate(...args),
      update: (...args: unknown[]) => mockLeadUpdate(...args),
      updateMany: (...args: unknown[]) => mockLeadUpdateMany(...args),
    },
    followUp: {
      findMany: (...args: unknown[]) => mockFollowUpFindMany(...args),
    },
    importBatch: {
      create: (...args: unknown[]) => mockImportBatchCreate(...args),
    },
    auditLog: {
      create: (...args: unknown[]) => mockAuditLogCreate(...args),
    },
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) => cb(client),
  };
  return { prisma: client };
});

import { signSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { PATCH as leadPatch } from "@/app/api/leads/[id]/route";
import { POST as importPOST } from "@/app/api/leads/import/route";
import { POST as assignPOST } from "@/app/api/leads/assign/route";
import { POST as usersPOST } from "@/app/api/users/route";
import { PATCH as userPatch } from "@/app/api/users/[id]/route";
import { GET as exportGET, escapeCsvCell } from "@/app/api/reports/export/route";
import { GET as notificationsGET } from "@/app/api/notifications/route";

describe("Phase 2 Manual Calling & A3 APIs", () => {
  let callerToken: string;
  let managerToken: string;
  let adminToken: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    process.env.JWT_ACCESS_SECRET = "test-secret-key-at-least-32-chars-long";
    callerToken = await signSessionToken({
      sub: "usr_caller",
      email: "caller@example.com",
      name: "Caller",
      role: "TELECALLER",
      sessionVersion: 1,
    });
    managerToken = await signSessionToken({
      sub: "usr_mgr",
      email: "mgr@example.com",
      name: "Manager",
      role: "MANAGER",
      sessionVersion: 1,
    });
    adminToken = await signSessionToken({
      sub: "usr_admin",
      email: "admin@example.com",
      name: "Admin",
      role: "ADMIN",
      sessionVersion: 1,
    });
  });

  it("N10 & F015: manager reassigns lead by userId; telecaller gets 403; stale updatedAt returns 409", async () => {
    const staleDate = new Date("2026-12-25T10:00:00.000Z");

    // Telecaller cannot reassign
    mockUserFindUnique.mockResolvedValueOnce({
      id: "usr_caller",
      name: "Caller",
      email: "caller@example.com",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
    });
    mockLeadFindFirst.mockResolvedValueOnce({
      id: "lead_1",
      assignedUserId: "usr_caller",
      deletedAt: null,
      updatedAt: staleDate,
    });
    const denied = await leadPatch(
      new NextRequest("http://localhost:3000/api/leads/lead_1", {
        method: "PATCH",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${callerToken}` },
        body: JSON.stringify({ assignedUserId: "usr_caller_2" }),
      }),
      { params: Promise.resolve({ id: "lead_1" }) },
    );
    expect(denied.status).toBe(403);

    // Stale expectedUpdatedAt returns 409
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
      assignedUserId: "usr_caller",
      deletedAt: null,
      updatedAt: staleDate,
    });
    const conflict = await leadPatch(
      new NextRequest("http://localhost:3000/api/leads/lead_1", {
        method: "PATCH",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${managerToken}` },
        body: JSON.stringify({
          status: "contacted",
          expectedUpdatedAt: "2026-12-24T00:00:00.000Z",
        }),
      }),
      { params: Promise.resolve({ id: "lead_1" }) },
    );
    expect(conflict.status).toBe(409);

    // Manager reassigns to active target user
    mockUserFindUnique
      .mockResolvedValueOnce({
        id: "usr_mgr",
        name: "Manager",
        email: "mgr@example.com",
        role: "MANAGER",
        isActive: true,
        sessionVersion: 1,
      })
      .mockResolvedValueOnce({
        id: "usr_caller_2",
        name: "Priya Nair",
        isActive: true,
      });
    mockLeadFindFirst.mockResolvedValueOnce({
      id: "lead_1",
      assignedUserId: "usr_caller",
      assignedTo: "Caller",
      status: "new",
      deletedAt: null,
      updatedAt: staleDate,
    });
    mockLeadUpdate.mockResolvedValueOnce({
      id: "lead_1",
      assignedUserId: "usr_caller_2",
      assignedTo: "Priya Nair",
      status: "new",
    });

    const ok = await leadPatch(
      new NextRequest("http://localhost:3000/api/leads/lead_1", {
        method: "PATCH",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${managerToken}` },
        body: JSON.stringify({
          assignedUserId: "usr_caller_2",
          expectedUpdatedAt: staleDate.toISOString(),
        }),
      }),
      { params: Promise.resolve({ id: "lead_1" }) },
    );
    expect(ok.status).toBe(200);
    expect(mockLeadUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          assignedUserId: "usr_caller_2",
          assignedTo: "Priya Nair",
        }),
      }),
    );
  });

  it("F011: POST /api/leads/import deduplicates existing and in-batch phones", async () => {
    mockUserFindUnique.mockResolvedValueOnce({
      id: "usr_mgr",
      name: "Manager",
      email: "mgr@example.com",
      role: "MANAGER",
      isActive: true,
      sessionVersion: 1,
    });
    mockLeadFindMany.mockResolvedValueOnce([{ phoneNormalized: "+919876543210" }]);
    mockLeadCreate.mockResolvedValue({ id: "lead_imp" });
    mockImportBatchCreate.mockResolvedValueOnce({ id: "batch_1" });

    const csv = [
      "name,phone,city",
      "Existing,+91 9876543210,Delhi",
      "Fresh One,9876500001,Mumbai",
      "Fresh Dup,09876500001,Mumbai",
      "Bad Row,123,Pune",
    ].join("\n");

    const res = await importPOST(
      new NextRequest("http://localhost:3000/api/leads/import", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${managerToken}` },
        body: JSON.stringify({ csv, filename: "test.csv" }),
      }),
    );
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.importedCount).toBe(1);
    expect(data.duplicateCount).toBe(2);
    expect(data.errorCount).toBe(1);
  });

  it("A3: bulk assign equal split distributes leads across target users", async () => {
    mockUserFindUnique.mockResolvedValueOnce({
      id: "usr_mgr",
      name: "Manager",
      email: "mgr@example.com",
      role: "MANAGER",
      isActive: true,
      sessionVersion: 1,
    });
    mockUserFindMany.mockResolvedValueOnce([
      { id: "u1", name: "Alice" },
      { id: "u2", name: "Bob" },
    ]);
    mockLeadUpdateMany.mockResolvedValue({ count: 1 });

    const res = await assignPOST(
      new NextRequest("http://localhost:3000/api/leads/assign", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${managerToken}` },
        body: JSON.stringify({
          leadIds: ["l1", "l2", "l3"],
          userIds: ["u1", "u2"],
          mode: "split",
        }),
      }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).updatedCount).toBe(3);
  });

  it("A3 & N08: admin creates user and bumps sessionVersion on role change / deactivate", async () => {
    mockUserFindUnique
      .mockResolvedValueOnce({
        id: "usr_admin",
        name: "Admin",
        email: "admin@example.com",
        role: "ADMIN",
        isActive: true,
        sessionVersion: 1,
      })
      .mockResolvedValueOnce(null);
    mockUserCreate.mockResolvedValueOnce({
      id: "usr_new",
      name: "New Caller",
      email: "new@example.com",
      role: "TELECALLER",
      isActive: true,
    });

    const createRes = await usersPOST(
      new NextRequest("http://localhost:3000/api/users", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${adminToken}` },
        body: JSON.stringify({
          name: "New Caller",
          email: "new@example.com",
          role: "TELECALLER",
          phone: "9876543210",
        }),
      }),
    );
    expect(createRes.status).toBe(201);

    mockUserFindUnique
      .mockResolvedValueOnce({
        id: "usr_admin",
        name: "Admin",
        email: "admin@example.com",
        role: "ADMIN",
        isActive: true,
        sessionVersion: 1,
      })
      .mockResolvedValueOnce({
        id: "usr_new",
        role: "TELECALLER",
        isActive: true,
        sessionVersion: 1,
      });
    mockUserUpdate.mockResolvedValueOnce({
      id: "usr_new",
      role: "MANAGER",
      isActive: false,
      sessionVersion: 2,
    });

    const patchRes = await userPatch(
      new NextRequest("http://localhost:3000/api/users/usr_new", {
        method: "PATCH",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${adminToken}` },
        body: JSON.stringify({ role: "MANAGER", isActive: false }),
      }),
      { params: Promise.resolve({ id: "usr_new" }) },
    );
    expect(patchRes.status).toBe(200);
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          sessionVersion: { increment: 1 },
        }),
      }),
    );
  });

  it("A3: CSV export escapes formula injection characters and writes audit log", async () => {
    expect(escapeCsvCell("=CMD()")).toBe("\"'=CMD()\"");
    expect(escapeCsvCell("+123")).toBe("\"'+123\"");
    expect(escapeCsvCell("Normal")).toBe("\"Normal\"");

    mockUserFindUnique.mockResolvedValueOnce({
      id: "usr_mgr",
      name: "Manager",
      email: "mgr@example.com",
      role: "MANAGER",
      isActive: true,
      sessionVersion: 1,
    });
    mockLeadFindMany.mockResolvedValueOnce([
      {
        code: "L-1",
        name: "=HYPERLINK(\"http://evil\")",
        phone: "+919876543210",
        email: null,
        city: "Delhi",
        status: "new",
        source: "Website",
        value: 1000,
        assignedTo: "Caller",
        disposition: null,
        lastContact: "Never",
        notes: "",
      },
    ]);

    const res = await exportGET(
      new NextRequest("http://localhost:3000/api/reports/export", {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${managerToken}` },
      }),
    );
    expect(res.status).toBe(200);
    const csv = await res.text();
    expect(csv).toContain("\"'=HYPERLINK");
    expect(mockAuditLogCreate).toHaveBeenCalledTimes(1);
  });

  it("A3: GET /api/notifications returns own due and overdue follow-ups", async () => {
    mockUserFindUnique.mockResolvedValueOnce({
      id: "usr_caller",
      name: "Caller",
      email: "caller@example.com",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
    });
    mockFollowUpFindMany.mockResolvedValueOnce([
      {
        id: "fu_overdue",
        dueAtDt: new Date(Date.now() - 48 * 60 * 60 * 1000),
        dueAt: "",
        needsDate: false,
        status: "pending",
      },
      {
        id: "fu_future",
        dueAtDt: new Date(Date.now() + 72 * 60 * 60 * 1000),
        dueAt: "",
        needsDate: false,
        status: "pending",
      },
    ]);

    const res = await notificationsGET(
      new NextRequest("http://localhost:3000/api/notifications", {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${callerToken}` },
      }),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.count).toBe(1);
    expect(data.notifications[0].id).toBe("fu_overdue");
  });
});
