import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockUserFindUnique = vi.fn();
const mockUserFindFirst = vi.fn();
const mockUserUpdate = vi.fn();
const mockLeadFindFirst = vi.fn();
const mockLeadUpdate = vi.fn();
const mockOtpFindFirst = vi.fn();
const mockOtpUpdate = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      findFirst: (...args: unknown[]) => mockUserFindFirst(...args),
      update: (...args: unknown[]) => mockUserUpdate(...args),
    },
    lead: {
      findFirst: (...args: unknown[]) => mockLeadFindFirst(...args),
      update: (...args: unknown[]) => mockLeadUpdate(...args),
    },
    otpCode: {
      findFirst: (...args: unknown[]) => mockOtpFindFirst(...args),
      update: (...args: unknown[]) => mockOtpUpdate(...args),
    },
  },
}));

import { hashPassword, signSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { resetRateLimiterForTests } from "@/lib/rate-limit";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import { POST as otpVerifyPOST } from "@/app/api/auth/otp/verify/route";
import { POST as googlePOST } from "@/app/api/auth/google/route";
import { GET as leadGet, PATCH as leadPatch, DELETE as leadDelete } from "@/app/api/leads/[id]/route";

vi.mock("@/lib/google-auth", () => ({
  verifyGoogleIdToken: vi.fn().mockResolvedValue({
    googleId: "g-123",
    email: "victim@example.com",
    name: "Victim",
    emailVerified: false,
  }),
  getGoogleOAuthConfig: vi.fn().mockReturnValue({ isConfigured: true }),
  generateGoogleAuthUrl: vi.fn(),
  exchangeGoogleCodeForProfile: vi.fn(),
}));

import { verifyGoogleIdToken } from "@/lib/google-auth";

describe("Phase 0 Security Controls", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimiterForTests();
    process.env.JWT_ACCESS_SECRET = "test-secret-key-at-least-32-chars-long";
  });

  it("N01: rejects OTP verify for unknown email without creating a user", async () => {
    mockUserFindFirst.mockResolvedValueOnce(null);
    const req = new NextRequest("http://localhost:3000/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ identifier: "stranger@example.com", otp: "123456" }),
    });
    const res = await otpVerifyPOST(req);
    expect(res.status).toBe(401);
  });

  it("N02: deactivated user's existing JWT cookie fails authentication", async () => {
    const token = await signSessionToken({
      sub: "usr_deactivated",
      email: "inactive@example.com",
      name: "Inactive",
      role: "TELECALLER",
      sessionVersion: 1,
    });
    mockUserFindUnique.mockResolvedValueOnce({
      id: "usr_deactivated",
      name: "Inactive",
      email: "inactive@example.com",
      role: "TELECALLER",
      isActive: false,
      sessionVersion: 1,
    });
    const req = new NextRequest("http://localhost:3000/api/leads/lead_1", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${token}` },
    });
    const res = await leadGet(req, { params: Promise.resolve({ id: "lead_1" }) });
    expect(res.status).toBe(401);
  });

  it("N02 & F002: telecaller gets 403 for another caller's lead and cannot delete leads; admin soft-deletes", async () => {
    const callerToken = await signSessionToken({
      sub: "usr_caller_1",
      email: "caller1@example.com",
      name: "Caller 1",
      role: "TELECALLER",
      sessionVersion: 1,
    });
    mockUserFindUnique.mockResolvedValue({
      id: "usr_caller_1",
      name: "Caller 1",
      email: "caller1@example.com",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
    });
    mockLeadFindFirst.mockResolvedValueOnce({
      id: "lead_other",
      code: "LD-001",
      assignedUserId: "usr_caller_2",
      deletedAt: null,
    });

    const getRes = await leadGet(
      new NextRequest("http://localhost:3000/api/leads/lead_other", {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${callerToken}` },
      }),
      { params: Promise.resolve({ id: "lead_other" }) },
    );
    expect(getRes.status).toBe(403);

    mockLeadFindFirst.mockResolvedValueOnce({
      id: "lead_other",
      code: "LD-001",
      assignedUserId: "usr_caller_2",
      deletedAt: null,
    });
    const patchRes = await leadPatch(
      new NextRequest("http://localhost:3000/api/leads/lead_other", {
        method: "PATCH",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${callerToken}` },
        body: JSON.stringify({ status: "contacted" }),
      }),
      { params: Promise.resolve({ id: "lead_other" }) },
    );
    expect(patchRes.status).toBe(403);

    const delDenied = await leadDelete(
      new NextRequest("http://localhost:3000/api/leads/lead_other", {
        method: "DELETE",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${callerToken}` },
      }),
      { params: Promise.resolve({ id: "lead_other" }) },
    );
    expect(delDenied.status).toBe(403);

    // Admin soft-deletes
    const adminToken = await signSessionToken({
      sub: "usr_admin",
      email: "admin@example.com",
      name: "Admin",
      role: "ADMIN",
      sessionVersion: 1,
    });
    mockUserFindUnique.mockResolvedValueOnce({
      id: "usr_admin",
      name: "Admin",
      email: "admin@example.com",
      role: "ADMIN",
      isActive: true,
      sessionVersion: 1,
    });
    mockLeadFindFirst.mockResolvedValueOnce({
      id: "lead_other",
      code: "LD-001",
      assignedUserId: "usr_caller_2",
      deletedAt: null,
    });
    mockLeadUpdate.mockResolvedValueOnce({ id: "lead_other", deletedAt: new Date() });
    const delOk = await leadDelete(
      new NextRequest("http://localhost:3000/api/leads/lead_other", {
        method: "DELETE",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${adminToken}` },
      }),
      { params: Promise.resolve({ id: "lead_other" }) },
    );
    expect(delOk.status).toBe(200);
    expect(mockLeadUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "lead_other" },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      }),
    );
  });

  it("N03: rejects unverified Google email and clears passwordHash on unverified pre-created account", async () => {
    // 1. Unverified Google email
    const unverifiedRes = await googlePOST(
      new NextRequest("http://localhost:3000/api/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential: "tok" }),
      }),
    );
    expect(unverifiedRes.status).toBe(403);

    // 2. Verified Google email linking to an unverified password account clears passwordHash
    vi.mocked(verifyGoogleIdToken).mockResolvedValueOnce({
      googleId: "g-123",
      email: "victim@example.com",
      name: "Victim",
      emailVerified: true,
    });
    mockUserFindUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: "usr_victim",
      name: "Victim",
      email: "victim@example.com",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
      emailVerified: false,
      passwordHash: "attacker-set-hash",
      avatar: "V",
    });
    mockUserUpdate.mockResolvedValueOnce({
      id: "usr_victim",
      name: "Victim",
      email: "victim@example.com",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
      avatar: "V",
    });

    const okRes = await googlePOST(
      new NextRequest("http://localhost:3000/api/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential: "tok" }),
      }),
    );
    expect(okRes.status).toBe(200);
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ passwordHash: null, emailVerified: true }),
      }),
    );
  });

  it("F003: rate limits repeated failed login attempts with 429", async () => {
    const hash = await hashPassword("RightPass#1");
    mockUserFindUnique.mockResolvedValue({
      id: "usr_1",
      name: "User",
      email: "user@example.com",
      passwordHash: hash,
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
    });

    for (let i = 0; i < 5; i++) {
      const r = await loginPOST(
        new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email: "user@example.com", password: "Wrong" }),
        }),
      );
      expect(r.status).toBe(401);
    }

    const blocked = await loginPOST(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: "user@example.com", password: "Wrong" }),
      }),
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
  });

  it("F006: rejects cross-site mutating requests with 403", async () => {
    const res = await loginPOST(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "sec-fetch-site": "cross-site",
          origin: "https://evil.example.com",
        },
        body: JSON.stringify({ email: "a@b.com", password: "password123" }),
      }),
    );
    expect(res.status).toBe(403);
  });
});
