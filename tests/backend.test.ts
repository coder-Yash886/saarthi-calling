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
const mockFollowUpCreate = vi.fn();
const mockContactCreate = vi.fn();
const mockQueryRaw = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: (...args: unknown[]) => mockQueryRaw(...args),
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
      create: (...args: unknown[]) => mockCallLogCreate(...args),
    },
    followUp: {
      findMany: (...args: unknown[]) => mockFollowUpFindMany(...args),
      create: (...args: unknown[]) => mockFollowUpCreate(...args),
    },
    contactInquiry: {
      create: (...args: unknown[]) => mockContactCreate(...args),
    },
  },
}));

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
import { generateGoogleAuthUrl, getGoogleOAuthConfig } from "@/lib/google-auth";
import { generateNumericOtp, hashOtp } from "@/lib/otp";
import { GET as healthGET } from "@/app/api/health/route";
import { POST as signupPOST } from "@/app/api/auth/signup/route";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import { GET as googleGET, POST as googlePOST, GOOGLE_STATE_COOKIE } from "@/app/api/auth/google/route";
import { GET as googleCallbackGET } from "@/app/api/auth/google/callback/route";
import { POST as otpSendPOST } from "@/app/api/auth/otp/send/route";
import { POST as otpVerifyPOST } from "@/app/api/auth/otp/verify/route";
import { GET as leadsGET, POST as leadsPOST } from "@/app/api/leads/route";
import { POST as callsPOST } from "@/app/api/calls/route";
import { POST as contactPOST } from "@/app/api/contact/route";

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

  it("GET /api/auth/google/callback exchanges code, creates user, sets session cookie", async () => {
    mockExchangeGoogleCode.mockResolvedValueOnce({
      googleId: "google-sub-999",
      email: "user@gmail.com",
      name: "Google User",
      emailVerified: true,
    });
    mockUserFindUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    mockUserCreate.mockResolvedValueOnce({
      id: "usr_g1",
      name: "Google User",
      email: "user@gmail.com",
      role: "Telecaller",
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
    expect(mockUserCreate).toHaveBeenCalledTimes(1);
  });

  it("POST /api/auth/google verifies ID token and sets session cookie", async () => {
    mockVerifyGoogleIdToken.mockResolvedValueOnce({
      googleId: "google-sub-777",
      email: "onetap@gmail.com",
      name: "OneTap User",
      emailVerified: true,
    });
    mockUserFindUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    mockUserCreate.mockResolvedValueOnce({
      id: "usr_g2",
      name: "OneTap User",
      email: "onetap@gmail.com",
      role: "Telecaller",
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
  });

  it("GET /api/health returns database connected", async () => {
    mockQueryRaw.mockResolvedValueOnce([{ "?column?": 1 }]);
    const res = await healthGET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.database).toBe("connected");
  });

  it("POST /api/auth/signup creates a user and sets session cookie", async () => {
    mockUserFindUnique.mockResolvedValueOnce(null);
    mockUserCreate.mockResolvedValueOnce({
      id: "usr_1",
      name: "Riya Sharma",
      email: "riya@example.com",
      role: "Telecaller",
      avatar: "RS",
    });

    const req = new NextRequest("http://localhost:3000/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        name: "Riya Sharma",
        email: "riya@example.com",
        password: "Password123",
      }),
    });
    const res = await signupPOST(req);
    expect(res.status).toBe(201);
    expect(res.cookies.get(SESSION_COOKIE_NAME)?.value).toBeTruthy();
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

    mockOtpFindFirst.mockResolvedValueOnce({
      id: "otp_1",
      identifier: "+919876543210",
      codeHash: hashOtp(sendData.devOtp),
      expiresAt: new Date(Date.now() + 60_000),
      attempts: 0,
    });
    mockOtpUpdate.mockResolvedValueOnce({});
    mockUserFindFirst.mockResolvedValueOnce(null);
    mockUserCreate.mockResolvedValueOnce({
      id: "usr_otp",
      name: "User 3210",
      email: "919876543210@phone.saarthi.local",
      role: "Telecaller",
      avatar: "U3",
    });

    const verifyReq = new NextRequest("http://localhost:3000/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ identifier: "+919876543210", otp: sendData.devOtp }),
    });
    const verifyRes = await otpVerifyPOST(verifyReq);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.cookies.get(SESSION_COOKIE_NAME)?.value).toBeTruthy();
  });

  it("GET /api/leads & POST /api/leads & POST /api/calls work for authenticated user", async () => {
    mockLeadFindMany.mockResolvedValueOnce([{ id: "lead_1", code: "L-1001", name: "Rajesh" }]);
    const listRes = await leadsGET(new NextRequest("http://localhost:3000/api/leads"));
    expect(listRes.status).toBe(200);
    expect((await listRes.json()).leads).toHaveLength(1);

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
    mockLeadCount.mockResolvedValueOnce(8);
    mockLeadCreate.mockResolvedValueOnce({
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

    mockLeadFindFirst.mockResolvedValueOnce({ id: "lead_new", phone: "+91 99999 88888" });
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
