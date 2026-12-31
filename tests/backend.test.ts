import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// Mock Prisma & Google OAuth & Mailer for isolated unit/route testing
const mockUserFindUnique = vi.fn();
const mockUserFindFirst = vi.fn();
const mockUserFindMany = vi.fn();
const mockUserCreate = vi.fn();
const mockUserUpdate = vi.fn();
const mockOtpFindFirst = vi.fn();
const mockOtpUpdateMany = vi.fn();
const mockOtpCreate = vi.fn();
const mockOtpUpdate = vi.fn();
const mockLeadFindMany = vi.fn();
const mockLeadFindFirst = vi.fn();
const mockLeadCount = vi.fn();
const mockLeadCreate = vi.fn();
const mockLeadUpdate = vi.fn();
const mockCallLogCreate = vi.fn();
const mockFollowUpFindMany = vi.fn();
const mockFollowUpFindFirst = vi.fn();
const mockFollowUpCreate = vi.fn();
const mockFollowUpUpdate = vi.fn();
const mockCallLogFindMany = vi.fn();
const mockContactCreate = vi.fn();
const mockQueryRaw = vi.fn();

vi.mock("@/lib/prisma", () => {
  const client = {
    $queryRaw: (...args: unknown[]) => mockQueryRaw(...args),
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) => cb(client),
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      findFirst: (...args: unknown[]) => mockUserFindFirst(...args),
      findMany: (...args: unknown[]) => mockUserFindMany(...args),
      create: (...args: unknown[]) => mockUserCreate(...args),
      update: (...args: unknown[]) => mockUserUpdate(...args),
    },
    otpCode: {
      findFirst: (...args: unknown[]) => mockOtpFindFirst(...args),
      updateMany: (...args: unknown[]) => mockOtpUpdateMany(...args),
      create: (...args: unknown[]) => mockOtpCreate(...args),
      update: (...args: unknown[]) => mockOtpUpdate(...args),
    },
    lead: {
      findMany: (...args: unknown[]) => mockLeadFindMany(...args),
      findFirst: (...args: unknown[]) => mockLeadFindFirst(...args),
      count: (...args: unknown[]) => mockLeadCount(...args),
      create: (...args: unknown[]) => mockLeadCreate(...args),
      update: (...args: unknown[]) => mockLeadUpdate(...args),
    },
    callLog: {
      findMany: (...args: unknown[]) => mockCallLogFindMany(...args),
      create: (...args: unknown[]) => mockCallLogCreate(...args),
    },
    followUp: {
      findMany: (...args: unknown[]) => mockFollowUpFindMany(...args),
      findFirst: (...args: unknown[]) => mockFollowUpFindFirst(...args),
      create: (...args: unknown[]) => mockFollowUpCreate(...args),
      update: (...args: unknown[]) => mockFollowUpUpdate(...args),
    },
    contactInquiry: {
      create: (...args: unknown[]) => mockContactCreate(...args),
    },
  };
  return { prisma: client };
});

vi.mock("@/lib/mailer", () => ({
  sendEmail: vi.fn().mockResolvedValue({ sent: false, error: "mocked" }),
}));

const mockExchangeGoogleCode = vi.fn();
const mockVerifyGoogleIdToken = vi.fn();

vi.mock("@/lib/google-auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/google-auth")>("@/lib/google-auth");
  return {
    ...actual,
    exchangeGoogleCodeForProfile: (...args: unknown[]) => mockExchangeGoogleCode(...args),
    verifyGoogleIdToken: (...args: unknown[]) => mockVerifyGoogleIdToken(...args),
  };
});

const mockCookieGet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    get: (...args: unknown[]) => mockCookieGet(...args),
  }),
}));

import { hashPassword, verifyPassword, signSessionToken, verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { resetRateLimiterForTests } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/mailer";
import { generateGoogleAuthUrl, getGoogleOAuthConfig } from "@/lib/google-auth";
import { generateNumericOtp, hashOtp } from "@/lib/otp";
import {
  sanitizePostgresUrl,
  resolveDatabaseConfig,
  diagnosePostgresUrl,
} from "@/lib/database-url";
import { GET as healthGET } from "@/app/api/health/route";
import { POST as signupPOST } from "@/app/api/auth/signup/route";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import { GET as googleGET, POST as googlePOST, GOOGLE_STATE_COOKIE } from "@/app/api/auth/google/route";
import { GET as googleCallbackGET } from "@/app/api/auth/google/callback/route";
import { POST as otpSendPOST } from "@/app/api/auth/otp/send/route";
import { POST as otpVerifyPOST } from "@/app/api/auth/otp/verify/route";
import { GET as meGET } from "@/app/api/auth/me/route";
import { POST as forgotSendPOST } from "@/app/api/auth/forgot-password/send/route";
import { POST as forgotVerifyPOST } from "@/app/api/auth/forgot-password/verify/route";
import { POST as forgotResetPOST } from "@/app/api/auth/forgot-password/reset/route";
import { GET as leadsGET, POST as leadsPOST } from "@/app/api/leads/route";
import { GET as callsGET, POST as callsPOST } from "@/app/api/calls/route";
import { GET as followUpsGET, POST as followUpsPOST, PATCH as followUpsPATCH } from "@/app/api/followups/route";
import { GET as teamGET } from "@/app/api/team/route";
import { POST as contactPOST } from "@/app/api/contact/route";

process.env.JWT_ACCESS_SECRET = "test_access_secret_for_vitest_only_32_chars";

describe("Auth & Security Helpers", () => {
  it("hashes and verifies passwords with bcryptjs", async () => {
    const hash = await hashPassword("SecretPass#2026");
    expect(hash).not.toBe("SecretPass#2026");
    expect(await verifyPassword("SecretPass#2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPass", hash)).toBe(false);
  });

  it("signs and verifies JWT session tokens", async () => {
    const token = await signSessionToken({
      sub: "user_1",
      email: "agent@karyasaarthi.com",
      name: "Agent One",
      role: "Telecaller",
    });
    const decoded = await verifySessionToken(token);
    expect(decoded).toMatchObject({
      sub: "user_1",
      email: "agent@karyasaarthi.com",
      name: "Agent One",
      role: "Telecaller",
    });
    expect(await verifySessionToken(`${token}tampered`)).toBeNull();
  });

  it("generates 6-digit OTPs and SHA-256 hashes", () => {
    const code = generateNumericOtp(6);
    expect(code).toMatch(/^\d{6}$/);
    expect(hashOtp(code)).toHaveLength(64);
  });

  it("refuses to sign sessions without JWT_ACCESS_SECRET configured", async () => {
    const original = process.env.JWT_ACCESS_SECRET;
    delete process.env.JWT_ACCESS_SECRET;
    try {
      await expect(
        signSessionToken({
          sub: "user_1",
          email: "agent@karyasaarthi.com",
          name: "Agent One",
          role: "Telecaller",
        }),
      ).rejects.toThrow("JWT_ACCESS_SECRET is not configured");
      expect(await verifySessionToken("any-token")).toBeNull();
    } finally {
      process.env.JWT_ACCESS_SECRET = original;
    }
  });
});

describe("Google OAuth 2.0", () => {
  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = "706000603899-test.apps.googleusercontent.com";
    process.env.GOOGLE_CLIENT_SECRET = "GOCSPX-test-secret";
    process.env.GOOGLE_REDIRECT_URI = "http://localhost:3000/api/auth/google/callback";
    vi.clearAllMocks();
  });

  it("builds valid Google OAuth authorization URL", () => {
    const cfg = getGoogleOAuthConfig("http://localhost:3000");
    expect(cfg.isConfigured).toBe(true);

    const url = new URL(generateGoogleAuthUrl("csrf-state-123", "http://localhost:3000"));
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("client_id")).toBe("706000603899-test.apps.googleusercontent.com");
    expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:3000/api/auth/google/callback");
    expect(url.searchParams.get("state")).toBe("csrf-state-123");
    expect(url.searchParams.get("scope")).toContain("email");
  });

  it("derives the Google callback URL from the request origin on non-localhost deployments", () => {
    const url = new URL(
      generateGoogleAuthUrl("csrf-state-456", "https://saarthi-calling.vercel.app"),
    );
    expect(url.searchParams.get("redirect_uri")).toBe(
      "https://saarthi-calling.vercel.app/api/auth/google/callback",
    );
  });

  it("GET /api/auth/google redirects to Google with state cookie", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/google");
    const res = await googleGET(req);
    expect(res.status).toBe(307);
    const location = res.headers.get("location") || "";
    expect(location).toContain("https://accounts.google.com/o/oauth2/v2/auth");
    expect(res.cookies.get(GOOGLE_STATE_COOKIE)?.value).toBeTruthy();
  });

  it("GET /api/auth/google/callback rejects mismatched state", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/auth/google/callback?code=abc&state=wrong-state",
      { headers: { cookie: `${GOOGLE_STATE_COOKIE}=expected-state` } },
    );
    const res = await googleCallbackGET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login?error=google_state_mismatch");
  });

  it("GET /api/auth/google/callback rejects unknown user and signs in existing active user", async () => {
    // Unknown user -> rejected (N01)
    mockExchangeGoogleCode.mockResolvedValueOnce({
      googleId: "google-sub-unknown",
      email: "unknown@gmail.com",
      name: "Unknown User",
      emailVerified: true,
    });
    mockUserFindUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(null);

    const unknownReq = new NextRequest(
      "http://localhost:3000/api/auth/google/callback?code=valid-code&state=valid-state",
      { headers: { cookie: `${GOOGLE_STATE_COOKIE}=valid-state` } },
    );
    const unknownRes = await googleCallbackGET(unknownReq);
    expect(unknownRes.status).toBe(307);
    expect(unknownRes.headers.get("location")).toBe("http://localhost:3000/login?error=account_not_found");
    expect(mockUserCreate).not.toHaveBeenCalled();

    // Existing active user -> signed in
    mockExchangeGoogleCode.mockResolvedValueOnce({
      googleId: "google-sub-999",
      email: "user@gmail.com",
      name: "Google User",
      emailVerified: true,
    });
    mockUserFindUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: "usr_g1",
      name: "Google User",
      email: "user@gmail.com",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
      emailVerified: true,
      passwordHash: null,
      avatar: "GU",
    });
    mockUserUpdate.mockResolvedValueOnce({
      id: "usr_g1",
      name: "Google User",
      email: "user@gmail.com",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
      avatar: "GU",
    });

    const req = new NextRequest(
      "http://localhost:3000/api/auth/google/callback?code=valid-code&state=valid-state",
      { headers: { cookie: `${GOOGLE_STATE_COOKIE}=valid-state` } },
    );
    const res = await googleCallbackGET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
    expect(res.cookies.get(SESSION_COOKIE_NAME)?.value).toBeTruthy();
  });

  it("POST /api/auth/google verifies ID token for existing active user and sets session cookie", async () => {
    mockVerifyGoogleIdToken.mockResolvedValueOnce({
      googleId: "google-sub-777",
      email: "onetap@gmail.com",
      name: "OneTap User",
      emailVerified: true,
    });
    mockUserFindUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: "usr_g2",
      name: "OneTap User",
      email: "onetap@gmail.com",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
      emailVerified: true,
      passwordHash: null,
      avatar: "OU",
    });
    mockUserUpdate.mockResolvedValueOnce({
      id: "usr_g2",
      name: "OneTap User",
      email: "onetap@gmail.com",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
      avatar: "OU",
    });

    const req = new NextRequest("http://localhost:3000/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential: "mock-id-token" }),
    });
    const res = await googlePOST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.user.email).toBe("onetap@gmail.com");
    expect(res.cookies.get(SESSION_COOKIE_NAME)?.value).toBeTruthy();
  });
});

describe("Auth, OTP, Leads, Calls & Health Endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimiterForTests();
  });

  it("GET /api/health returns database connected without leaking config flags", async () => {
    mockQueryRaw.mockResolvedValueOnce([{ "?column?": 1 }]);
    const res = await healthGET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.database).toBe("connected");
    expect(data.jwtConfigured).toBeUndefined();
    expect(data.adminPasswordConfigured).toBeUndefined();
  });

  it("POST /api/auth/signup is disabled (returns 403)", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        name: "Riya Sharma",
        email: "riya@example.com",
        password: "Password123",
      }),
    });
    const res = await signupPOST(req);
    expect(res.status).toBe(403);
    expect(mockUserCreate).not.toHaveBeenCalled();
  });

  it("POST /api/auth/login rejects wrong password and accepts valid password", async () => {
    const hash = await hashPassword("ValidPass#1");
    mockUserFindUnique.mockResolvedValue({
      id: "usr_1",
      name: "Riya Sharma",
      email: "riya@example.com",
      passwordHash: hash,
      role: "Telecaller",
      avatar: "RS",
    });

    const badReq = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "riya@example.com", password: "Wrong" }),
    });
    expect((await loginPOST(badReq)).status).toBe(401);

    const goodReq = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "riya@example.com", password: "ValidPass#1" }),
    });
    const res = await loginPOST(goodReq);
    expect(res.status).toBe(200);
    expect(res.cookies.get(SESSION_COOKIE_NAME)?.value).toBeTruthy();
  });

  it("POST /api/auth/otp/send & verify work end-to-end", async () => {
    mockOtpUpdateMany.mockResolvedValue({ count: 0 });
    mockOtpCreate.mockResolvedValue({ id: "otp_1" });

    // Phone OTP uses preview mode and returns devOtp
    const sendReq = new NextRequest("http://localhost:3000/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ identifier: "+919876543210" }),
    });
    const sendRes = await otpSendPOST(sendReq);
    expect(sendRes.status).toBe(200);
    const sendData = await sendRes.json();
    expect(sendData.devOtp).toMatch(/^\d{6}$/);

    mockUserFindFirst.mockResolvedValueOnce({
      id: "usr_otp",
      name: "User 3210",
      email: "919876543210@phone.saarthi.local",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 1,
      avatar: "U3",
    });
    mockOtpFindFirst.mockResolvedValueOnce({
      id: "otp_1",
      identifier: "+919876543210",
      codeHash: hashOtp(sendData.devOtp),
      expiresAt: new Date(Date.now() + 60_000),
      attempts: 0,
    });
    mockOtpUpdate.mockResolvedValueOnce({});

    const verifyReq = new NextRequest("http://localhost:3000/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ identifier: "+919876543210", otp: sendData.devOtp }),
    });
    const verifyRes = await otpVerifyPOST(verifyReq);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.cookies.get(SESSION_COOKIE_NAME)?.value).toBeTruthy();
  });

  it("POST /api/auth/otp/send sends email OTP and revokes it when SMTP fails", async () => {
    mockOtpUpdateMany.mockResolvedValue({ count: 0 });
    mockOtpCreate.mockResolvedValue({ id: "otp_email" });

    vi.mocked(sendEmail).mockResolvedValueOnce({ sent: true });
    const emailReq = new NextRequest("http://localhost:3000/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ identifier: "agent@example.com" }),
    });
    const emailRes = await otpSendPOST(emailReq);
    expect(emailRes.status).toBe(200);
    const emailData = await emailRes.json();
    expect(emailData.delivery).toBe("email");
    expect(emailData.devOtp).toBeUndefined();
    expect(vi.mocked(sendEmail)).toHaveBeenCalledWith(
      expect.objectContaining({ to: "agent@example.com" }),
    );

    mockOtpUpdateMany.mockClear();
    vi.mocked(sendEmail).mockResolvedValueOnce({ sent: false, error: "SMTP down" });
    const failReq = new NextRequest("http://localhost:3000/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ identifier: "agent@example.com" }),
    });
    const failRes = await otpSendPOST(failReq);
    expect(failRes.status).toBe(502);
    expect((await failRes.json()).error).toBe("Unable to send OTP email right now. Please try again later.");
    expect(mockOtpUpdateMany).toHaveBeenCalledTimes(2);
  });

  it("rejects phone OTP in production instead of returning a fake success", async () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      const req = new NextRequest("http://localhost:3000/api/auth/otp/send", {
        method: "POST",
        body: JSON.stringify({ identifier: "+919876543210" }),
      });
      const res = await otpSendPOST(req);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toContain("SMS OTP is not configured");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("POST /api/auth/forgot-password send, verify and reset flow works", async () => {
    mockUserFindFirst.mockResolvedValueOnce({
      id: "usr_1",
      name: "Riya Sharma",
      email: "riya@example.com",
      phone: null,
    });
    mockOtpUpdateMany.mockResolvedValue({ count: 0 });
    mockOtpCreate.mockResolvedValue({ id: "otp_reset" });
    vi.mocked(sendEmail).mockResolvedValueOnce({ sent: true });

    const sendRes = await forgotSendPOST(
      new NextRequest("http://localhost:3000/api/auth/forgot-password/send", {
        method: "POST",
        body: JSON.stringify({ identifier: "riya@example.com" }),
      }),
    );
    expect(sendRes.status).toBe(200);
    expect((await sendRes.json()).delivery).toBe("email");

    const sentCall = vi.mocked(sendEmail).mock.calls.at(-1);
    const text = String(sentCall?.[0]?.text ?? "");
    const code = text.match(/\b(\d{6})\b/)?.[1];
    expect(code).toBeTruthy();

    const otpRecord = {
      id: "otp_reset",
      identifier: "riya@example.com",
      codeHash: hashOtp(code as string),
      expiresAt: new Date(Date.now() + 60_000),
      attempts: 0,
    };
    mockOtpFindFirst.mockResolvedValueOnce(otpRecord);
    const verifyRes = await forgotVerifyPOST(
      new NextRequest("http://localhost:3000/api/auth/forgot-password/verify", {
        method: "POST",
        body: JSON.stringify({ identifier: "riya@example.com", otp: code }),
      }),
    );
    expect(verifyRes.status).toBe(200);

    mockUserFindFirst.mockResolvedValueOnce({
      id: "usr_1",
      name: "Riya Sharma",
      email: "riya@example.com",
    });
    mockOtpFindFirst.mockResolvedValueOnce(otpRecord);
    mockOtpUpdate.mockResolvedValueOnce({});
    mockUserUpdate.mockResolvedValueOnce({});
    const resetRes = await forgotResetPOST(
      new NextRequest("http://localhost:3000/api/auth/forgot-password/reset", {
        method: "POST",
        body: JSON.stringify({
          identifier: "riya@example.com",
          otp: code,
          newPassword: "NewPassword#2026",
        }),
      }),
    );
    expect(resetRes.status).toBe(200);
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "usr_1" } }),
    );
  });

  it("GET protected routes reject unauthenticated requests", async () => {
    const req = new NextRequest("http://localhost:3000/api/leads");
    expect((await leadsGET(req)).status).toBe(401);
    expect((await teamGET(req)).status).toBe(401);
    expect((await callsGET(req)).status).toBe(401);
    expect((await followUpsGET(req)).status).toBe(401);
    expect((await meGET(req)).status).toBe(401);
  });

  it("GET /api/leads & POST /api/leads & POST /api/calls work for authenticated user", async () => {
    const token = await signSessionToken({
      sub: "usr_1",
      email: "riya@example.com",
      name: "Riya Sharma",
      role: "Telecaller",
    });
    mockCookieGet.mockReturnValue({ value: token });
    mockUserFindUnique.mockResolvedValue({
      id: "usr_1",
      name: "Riya Sharma",
      email: "riya@example.com",
      role: "Telecaller",
    });
    const authHeaders = { headers: { cookie: `${SESSION_COOKIE_NAME}=${token}` } };

    mockLeadFindMany.mockResolvedValueOnce([{ id: "lead_1", code: "L-1001", name: "Rajesh" }]);
    const listRes = await leadsGET(new NextRequest("http://localhost:3000/api/leads", authHeaders));
    expect(listRes.status).toBe(200);
    expect((await listRes.json()).leads).toHaveLength(1);

    mockLeadCreate
      .mockRejectedValueOnce({ code: "P2002" })
      .mockResolvedValueOnce({
        id: "lead_new",
        code: "L-1009",
        name: "Ankit Patel",
        phone: "+91 99999 88888",
      });

    const createRes = await leadsPOST(
      new NextRequest("http://localhost:3000/api/leads", {
        method: "POST",
        body: JSON.stringify({ name: "Ankit Patel", phone: "+91 99999 88888", city: "Surat" }),
      }),
    );
    expect(createRes.status).toBe(201);
    expect(mockLeadCreate).toHaveBeenCalledTimes(2);

    mockLeadFindFirst.mockResolvedValueOnce({
      id: "lead_new",
      phone: "+91 99999 88888",
      assignedUserId: "usr_1",
      deletedAt: null,
    });
    mockCallLogCreate.mockResolvedValueOnce({ id: "call_1", disposition: "interested" });
    mockLeadUpdate.mockResolvedValueOnce({});
    mockUserUpdate.mockResolvedValueOnce({});

    const callRes = await callsPOST(
      new NextRequest("http://localhost:3000/api/calls", {
        method: "POST",
        body: JSON.stringify({ leadId: "lead_new", disposition: "interested", durationSeconds: 45 }),
      }),
    );
    expect(callRes.status).toBe(201);

    mockCallLogFindMany.mockResolvedValueOnce([{ id: "call_1" }]);
    const callsRes = await callsGET(new NextRequest("http://localhost:3000/api/calls", authHeaders));
    expect(callsRes.status).toBe(200);
    expect((await callsRes.json()).calls).toHaveLength(1);

    mockUserFindMany.mockResolvedValueOnce([{ id: "usr_1", name: "Riya Sharma" }]);
    const teamRes = await teamGET(new NextRequest("http://localhost:3000/api/team", authHeaders));
    expect(teamRes.status).toBe(200);
    expect((await teamRes.json()).members).toHaveLength(1);
  });

  it("follow-up GET, POST and PATCH work for authenticated user", async () => {
    const token = await signSessionToken({
      sub: "usr_1",
      email: "riya@example.com",
      name: "Riya Sharma",
      role: "Telecaller",
    });
    mockCookieGet.mockReturnValue({ value: token });
    mockUserFindUnique.mockResolvedValue({
      id: "usr_1",
      name: "Riya Sharma",
      email: "riya@example.com",
      role: "Telecaller",
    });
    const authHeaders = { headers: { cookie: `${SESSION_COOKIE_NAME}=${token}` } };

    mockFollowUpFindMany.mockResolvedValueOnce([{ id: "fu_1", leadName: "Rajesh" }]);
    const listRes = await followUpsGET(new NextRequest("http://localhost:3000/api/followups", authHeaders));
    expect(listRes.status).toBe(200);
    expect((await listRes.json()).followUps).toHaveLength(1);

    const dueIso = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    mockLeadFindFirst.mockResolvedValueOnce({
      id: "lead_1",
      name: "Rajesh",
      phone: "+919999988888",
      assignedUserId: "usr_1",
      deletedAt: null,
    });
    mockFollowUpCreate.mockResolvedValueOnce({ id: "fu_new", code: "FU-999", status: "pending", dueAtDt: new Date(dueIso) });
    const createRes = await followUpsPOST(
      new NextRequest("http://localhost:3000/api/followups", {
        method: "POST",
        body: JSON.stringify({ leadId: "lead_1", type: "call", dueAt: dueIso }),
      }),
    );
    expect(createRes.status).toBe(201);

    mockFollowUpFindFirst.mockResolvedValueOnce({ id: "fu_new", code: "FU-999", userId: "usr_1" });
    mockFollowUpUpdate.mockResolvedValueOnce({ id: "fu_new", status: "done" });
    const patchRes = await followUpsPATCH(
      new NextRequest("http://localhost:3000/api/followups", {
        method: "PATCH",
        body: JSON.stringify({ id: "fu_new", status: "done" }),
      }),
    );
    expect(patchRes.status).toBe(200);
  });

  it("POST /api/contact stores inquiry", async () => {
    mockContactCreate.mockResolvedValueOnce({ id: "inq_1", name: "Test", email: "t@e.com" });
    const res = await contactPOST(
      new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify({ name: "Test", email: "t@e.com", message: "Hello!" }),
      }),
    );
    expect(res.status).toBe(201);
  });
});

describe("Database URL sanitization", () => {
  it("keeps valid PostgreSQL URLs intact", () => {
    const url = "postgresql://postgres.ref:secret@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true&schema=saarthi_calling";
    expect(sanitizePostgresUrl(url)).toBe(url);
  });

  it("repairs quotes, whitespace and accidental env-key prefixes", () => {
    const url = 'DATABASE_URL="postgresql://user:pass@aws-0.pooler.supabase.com :6543/postgres?schema=saarthi_calling"';
    expect(sanitizePostgresUrl(url)).toBe(
      "postgresql://user:pass@aws-0.pooler.supabase.com:6543/postgres?schema=saarthi_calling",
    );
  });

  it("removes angle brackets and spaces from the hostname", () => {
    const url = "postgresql://user:p@ss/word#1@aws-0-ap-southeast-1.pooler.supabase.com :6543/postgres?schema=saarthi_calling";
    const sanitized = sanitizePostgresUrl(url);
    expect(sanitized).toBe(
      "postgresql://user:p%40ss%2Fword%231@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?schema=saarthi_calling",
    );
  });

  it("rejects placeholder or non-postgres URLs", () => {
    expect(sanitizePostgresUrl("postgresql://postgres:pass@<host>:6543/postgres")).toBeNull();
    expect(sanitizePostgresUrl("mysql://user:pass@localhost:3306/db")).toBeNull();
    expect(sanitizePostgresUrl(undefined)).toBeNull();
  });

  it("falls back to Supabase/Vercel POSTGRES_* aliases when DATABASE_URL is malformed", () => {
    const config = resolveDatabaseConfig({
      DATABASE_URL: "postgresql://postgres:pass@<host>:6543/postgres",
      POSTGRES_PRISMA_URL: "postgresql://postgres.ref:pass@aws-0.pooler.supabase.com:6543/postgres?pgbouncer=true",
    });
    expect(config.urlSource).toBe("POSTGRES_PRISMA_URL");
    expect(config.url).toContain("aws-0.pooler.supabase.com:6543");
    expect(config.url).toContain("schema=saarthi_calling");
    expect(config.issues).toEqual([]);
  });

  it("falls back to DIRECT_URL when DATABASE_URL is a placeholder host", () => {
    const config = resolveDatabaseConfig({
      DATABASE_URL: "postgresql://postgres:pass@<host>:6543/postgres",
      DIRECT_URL: "postgresql://postgres.ref:pass@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres",
    });
    expect(config.urlSource).toBe("DIRECT_URL");
    expect(config.url).toContain("aws-0-ap-southeast-1.pooler.supabase.com:5432");
    expect(config.issues).toEqual([]);
  });

  it("extracts PostgreSQL URLs wrapped by shell/tool output or spaced assignments", () => {
    const raw =
      "psql 'postgresql://user:pa ss@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true'";
    const sanitized = sanitizePostgresUrl(raw);
    expect(sanitized).toContain(
      "postgresql://user:pa%20ss@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres",
    );
    expect(sanitized).not.toContain("psql");
  });

  it("parses assignments with spaces around the equals sign and env-file lines", () => {
    const raw =
      'DATABASE_URL = "postgresql://user:pass@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?schema=saarthi_calling"\nDIRECT_URL="postgresql://user:pass@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres"';
    expect(sanitizePostgresUrl(raw)).toBe(
      "postgresql://user:pass@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?schema=saarthi_calling",
    );
  });

  it("collapses repeated dots in a malformed hostname", () => {
    const url = "postgresql://user:pass@aws-0..pooler.supabase.com:6543/postgres";
    expect(sanitizePostgresUrl(url)).toBe(
      "postgresql://user:pass@aws-0.pooler.supabase.com:6543/postgres",
    );
  });

  it("explains why a URL was rejected without leaking secrets", () => {
    const config = resolveDatabaseConfig({
      DATABASE_URL: "postgresql://postgres:supersecret@<host>:6543/postgres",
    });
    expect(config.url).toBeNull();
    expect(config.issues[0]).toContain("placeholder angle brackets");
    expect(config.issues[0]).not.toContain("supersecret");
  });

  it("produces safe diagnostics without leaking credentials", () => {
    const diag = diagnosePostgresUrl(
      "postgresql://postgres:supersecret@<host>:6543/postgres?schema=saarthi_calling",
    );
    expect(diag.schemeFound).toBe("postgresql://");
    expect(diag.atSignCount).toBe(1);
    expect(diag.hasPlaceholderBrackets).toBe(true);
    expect(diag.hostInvalidCodePoints).toEqual(["U+003C", "U+003E"]);
    expect(JSON.stringify(diag)).not.toContain("supersecret");
  });
});
