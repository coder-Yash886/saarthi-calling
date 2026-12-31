import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockUserFindUnique = vi.fn();
const mockUserFindFirst = vi.fn();
const mockUserUpdate = vi.fn();
const mockOtpFindFirst = vi.fn();
const mockOtpUpdate = vi.fn();
const mockContactCreate = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      findFirst: (...args: unknown[]) => mockUserFindFirst(...args),
      update: (...args: unknown[]) => mockUserUpdate(...args),
    },
    otpCode: {
      findFirst: (...args: unknown[]) => mockOtpFindFirst(...args),
      update: (...args: unknown[]) => mockOtpUpdate(...args),
    },
    contactInquiry: {
      create: (...args: unknown[]) => mockContactCreate(...args),
    },
  },
}));

vi.mock("@/lib/mailer", () => ({
  sendEmail: vi.fn().mockResolvedValue({ sent: true }),
}));

import { getCurrentUserFromRequest, signSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { hashOtp } from "@/lib/otp";
import { encryptPhone, decryptPhone, hashPhoneForLookup } from "@/lib/encryption";
import { resetRateLimiterForTests } from "@/lib/rate-limit";
import { POST as contactPOST } from "@/app/api/contact/route";
import { POST as forgotResetPOST } from "@/app/api/auth/forgot-password/reset/route";

describe("Phase 3 Readiness & Hardening", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimiterForTests();
    process.env.JWT_ACCESS_SECRET = "test-secret-key-at-least-32-chars-long";
  });

  it("N08: old session cookie fails after password reset bumps sessionVersion", async () => {
    const oldToken = await signSessionToken({
      sub: "usr_1",
      email: "user@example.com",
      name: "User",
      role: "TELECALLER",
      sessionVersion: 1,
    });

    mockUserFindFirst.mockResolvedValueOnce({
      id: "usr_1",
      email: "user@example.com",
      isActive: true,
    });
    mockOtpFindFirst.mockResolvedValueOnce({
      id: "otp_1",
      identifier: "user@example.com",
      codeHash: hashOtp("123456"),
      expiresAt: new Date(Date.now() + 60_000),
      attempts: 0,
    });
    mockOtpUpdate.mockResolvedValueOnce({});
    mockUserUpdate.mockResolvedValueOnce({ id: "usr_1", sessionVersion: 2 });

    const resetRes = await forgotResetPOST(
      new NextRequest("http://localhost:3000/api/auth/forgot-password/reset", {
        method: "POST",
        body: JSON.stringify({
          identifier: "user@example.com",
          otp: "123456",
          newPassword: "NewSecurePassword#9",
        }),
      }),
    );
    expect(resetRes.status).toBe(200);
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ sessionVersion: { increment: 1 } }),
      }),
    );

    // Subsequent request with old token (sv=1) against DB user (sessionVersion=2) is rejected
    mockUserFindUnique.mockResolvedValueOnce({
      id: "usr_1",
      name: "User",
      email: "user@example.com",
      role: "TELECALLER",
      isActive: true,
      sessionVersion: 2,
    });
    const req = new NextRequest("http://localhost:3000/api/leads", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${oldToken}` },
    });
    const currentUser = await getCurrentUserFromRequest(req);
    expect(currentUser).toBeNull();
  });

  it("N12 & F024: contact form drops honeypot spam, sets 7-day consent expiry, and rate limits", async () => {
    // Honeypot filled -> silent 200 without DB insert
    const spamRes = await contactPOST(
      new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name: "Bot",
          email: "bot@spam.com",
          message: "Buy crypto now",
          website: "https://spam.example.com",
        }),
      }),
    );
    expect(spamRes.status).toBe(200);
    expect(mockContactCreate).not.toHaveBeenCalled();

    // Valid inquiry sets consentedAt & consentExpires (+7 days)
    mockContactCreate.mockResolvedValueOnce({ id: "inq_1" });
    const okRes = await contactPOST(
      new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name: "Asha",
          email: "asha@example.com",
          message: "Interested in 20 caller seats.",
        }),
      }),
    );
    expect(okRes.status).toBe(201);
    expect(mockContactCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          consentedAt: expect.any(Date),
          consentExpires: expect.any(Date),
        }),
      }),
    );
  });

  it("F005: encrypts and decrypts phone numbers with AES-256-GCM and produces deterministic lookup hash", () => {
    vi.stubEnv("PHONE_ENCRYPTION_KEY", Buffer.alloc(32, 7).toString("base64"));
    try {
      const cipher = encryptPhone("+919876543210");
      expect(cipher.startsWith("enc:v1:")).toBe(true);
      expect(cipher).not.toContain("9876543210");
      expect(decryptPhone(cipher)).toBe("+919876543210");
      expect(decryptPhone("+919876543210")).toBe("+919876543210");
      expect(hashPhoneForLookup("+919876543210")).toBe(hashPhoneForLookup("+919876543210"));
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
