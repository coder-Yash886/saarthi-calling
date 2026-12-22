"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, ArrowLeft, ArrowRight, CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import { LogoBadge, BrandName } from "@/components/layout/logo-badge";
import { KARYA_SAARTHI_URL } from "@/lib/site";

const RESEND_SECONDS = 30;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [identifier, setIdentifier] = React.useState("");
  const [error, setError] = React.useState("");
  const [otp, setOtp] = React.useState<string[]>(["", "", "", "", "", ""]);
  const [otpNotice, setOtpNotice] = React.useState("");
  const [resendIn, setResendIn] = React.useState(RESEND_SECONDS);
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showNew, setShowNew] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const otpRefs = React.useRef<Array<HTMLInputElement | null>>([]);

  React.useEffect(() => {
    if (step !== 2 || resendIn <= 0) return;
    const t = setInterval(() => setResendIn((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [step, resendIn]);

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim());
  const isPhone = /^[+]?[\d\s-]{10,15}$/.test(identifier.trim());

  async function toStep2() {
    if (!isEmail && !isPhone) {
      setError("Enter a valid work email or mobile number.");
      return;
    }
    setError("");
    setOtpNotice("");
    try {
      const res = await fetch("/api/auth/forgot-password/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send verification code.");
        return;
      }
      if (data.devOtp) {
        setOtpNotice(`Preview OTP: ${data.devOtp}`);
      } else if (data.message) {
        setOtpNotice(data.message);
      }
      setResendIn(RESEND_SECONDS);
      setOtp(["", "", "", "", "", ""]);
      setStep(2);
      setTimeout(() => otpRefs.current[0]?.focus(), 60);
    } catch {
      setError("Network error while sending verification code.");
    }
  }

  function handleOtpChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtp((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < 5) otpRefs.current[index + 1]?.focus();
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  async function toStep3() {
    const code = otp.join("");
    if (code.length !== 6) {
      setError("Enter the 6-digit verification code.");
      return;
    }
    setError("");
    try {
      const res = await fetch("/api/auth/forgot-password/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), otp: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        return;
      }
      setStep(3);
    } catch {
      setError("Network error while verifying code.");
    }
  }

  async function resetPassword() {
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setError("");
    try {
      const res = await fetch("/api/auth/forgot-password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          otp: otp.join(""),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to reset password.");
        return;
      }
      router.push("/login?reset=success");
    } catch {
      setError("Network error while resetting password.");
    }
  }

  const inputCls =
    "w-full pl-10 pr-3 py-2.5 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent dark:focus:ring-sky-400";
  const steps = [
    { n: 1, label: "Verify contact" },
    { n: 2, label: "Enter OTP" },
    { n: 3, label: "New password" },
  ];

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }

  return (
    <div className="relative flex flex-1 w-full min-w-0 max-w-full items-center justify-center overflow-hidden bg-background px-3 py-10 sm:px-4">
      <button
        type="button"
        onClick={handleBack}
        className="absolute top-4 left-4 z-10 inline-flex items-center gap-1.5 text-sm font-bold tracking-wide text-[#0F2C59] dark:text-sky-100 hover:text-[#0D9488] dark:hover:text-sky-300 px-3.5 py-2 rounded-xl border border-slate-300/80 dark:border-[#2B4C73] bg-white/85 dark:bg-[#102A43]/85 backdrop-blur-md shadow-sm hover:shadow-md transition-all cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="w-full min-w-0 max-w-md">
        <div className="flex flex-col items-center mb-8">
          <LogoBadge size={52} className="mb-4" />
          <BrandName align="center" className="[&_span:first-child]:text-2xl" />
        </div>

        <div className="rounded-3xl border border-slate-300/80 dark:border-[#2B4C73] bg-card/95 backdrop-blur p-4 shadow-2xl sm:p-8 shadow-sky-900/5 dark:shadow-black/30">
          <h1 className="text-xl font-extrabold tracking-wide text-foreground flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-accent dark:text-sky-300" /> Forgot password?
          </h1>
          <p className="text-sm text-muted-foreground mt-1 mb-6">
            Reset it in three quick steps — no support call needed.
          </p>

          <ol className="flex items-center gap-2 mb-7" aria-label="Progress">
            {steps.map((s, i) => (
              <React.Fragment key={s.n}>
                <li className="flex items-center gap-2 min-w-0">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      step > s.n
                        ? "bg-[#0D9488] text-white"
                        : step === s.n
                          ? "bg-[#0F2C59] text-white dark:bg-sky-400 dark:text-[#0B192C]"
                          : "bg-slate-200 text-slate-600 dark:bg-[#1E3A5F] dark:text-slate-300"
                    }`}
                  >
                    {step > s.n ? <CheckCircle2 className="h-4 w-4" /> : s.n}
                  </span>
                  <span className={`hidden sm:block truncate text-xs font-bold ${step === s.n ? "text-foreground" : "text-muted-foreground"}`}>
                    {s.label}
                  </span>
                </li>
                {i < steps.length - 1 && <li className={`h-px flex-1 ${step > s.n ? "bg-[#0D9488]" : "bg-slate-300 dark:bg-[#2B4C73]"}`} />}
              </React.Fragment>
            ))}
          </ol>

          {error && (
            <p role="alert" className="mb-4 rounded-lg border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-700 dark:text-red-300">
              {error}
            </p>
          )}

          {step === 1 && (
            <div className="space-y-4 animate-page-flip" style={{ transformOrigin: "left center" }}>
              <div className="space-y-2">
                <label htmlFor="reset-id" className="text-sm font-bold text-foreground">Work Email / Mobile</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <input
                    id="reset-id"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && toStep2()}
                    type="text"
                    autoComplete="off"
                    placeholder="name@company.com or +91 …"
                    className={inputCls}
                  />
                </div>
                <p className="text-xs text-muted-foreground">We&apos;ll send a 6-digit verification code to this contact.</p>
              </div>
              <button
                onClick={toStep2}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0F2C59] via-[#0D9488] to-[#0F766E] text-white font-extrabold tracking-wide py-3 shadow-lg hover:shadow-emerald-500/30 hover:scale-[1.01] active:scale-[0.99] transition-all"
              >
                Send Reset Link / OTP <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-page-flip" style={{ transformOrigin: "right center" }}>
              <div className="space-y-2">
                <span className="text-sm font-bold text-foreground">Enter 6-digit code</span>
                <p className="text-xs text-muted-foreground">
                  Sent to <span className="font-bold text-foreground">{identifier}</span>
                </p>
                {otpNotice && (
                  <p className="rounded-lg border border-emerald-300 dark:border-emerald-400/40 bg-emerald-50 dark:bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                    {otpNotice}
                  </p>
                )}
                <div className="flex gap-2 justify-between pt-1">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => {
                        otpRefs.current[i] = el;
                      }}
                      value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      inputMode="numeric"
                      autoComplete="off"
                      aria-label={`Digit ${i + 1}`}
                      className="h-12 min-w-0 flex-1 rounded-xl border border-input bg-background text-center text-xl font-extrabold text-foreground focus:outline-none focus:ring-2 focus:ring-accent dark:focus:ring-sky-400 sm:flex-none sm:w-12"
                    />
                  ))}
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                {resendIn > 0 ? (
                  <>Resend code in <span className="font-bold text-foreground tabular-nums">{resendIn}s</span></>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      void toStep2();
                    }}
                    className="font-bold text-[#0D9488] dark:text-sky-300 hover:underline"
                  >
                    Resend code
                  </button>
                )}
              </p>
              <button
                onClick={toStep3}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0F2C59] via-[#0D9488] to-[#0F766E] text-white font-extrabold tracking-wide py-3 shadow-lg hover:shadow-emerald-500/30 hover:scale-[1.01] active:scale-[0.99] transition-all"
              >
                <ShieldCheck className="h-4 w-4" /> Verify Code <ArrowRight className="h-4 w-4" />
              </button>
              <button onClick={() => { setStep(1); setError(""); }} className="w-full text-sm font-bold text-muted-foreground hover:text-foreground transition-colors">
                ← Use a different email / mobile
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-page-flip" style={{ transformOrigin: "right center" }}>
              <div className="space-y-2">
                <label htmlFor="new-pw" className="text-sm font-bold text-foreground">New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <input
                    id="new-pw"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    type={showNew ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className={`${inputCls} pr-11`}
                  />
                  <button type="button" onClick={() => setShowNew(!showNew)} aria-label={showNew ? "Hide password" : "Show password"} className="absolute right-3 top-3 text-muted-foreground hover:text-foreground">
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="confirm-pw" className="text-sm font-bold text-foreground">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <input
                    id="confirm-pw"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && resetPassword()}
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter your new password"
                    className={`${inputCls} pr-11`}
                  />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} aria-label={showConfirm ? "Hide password" : "Show password"} className="absolute right-3 top-3 text-muted-foreground hover:text-foreground">
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button
                onClick={resetPassword}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F59E0B] via-[#F97316] to-[#EA580C] text-white font-extrabold tracking-wide py-3 shadow-lg hover:scale-[1.01] active:scale-[0.99] transition-all"
              >
                Reset Password &amp; Sign In <CheckCircle2 className="h-4 w-4" />
              </button>
            </div>
          )}

          <p className="mt-7 border-t border-border pt-4 text-center text-xs text-muted-foreground">
            Powered by{" "}
            <a href={KARYA_SAARTHI_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0D9488] dark:text-sky-300 hover:underline hover:text-emerald-600 dark:hover:text-sky-200 transition-colors">
              Karya Saarthi
            </a>{" "}
            •{" "}
            <Link href="/terms" className="hover:underline">Terms</Link> •{" "}
            <Link href="/privacy" className="hover:underline">Privacy</Link>
          </p>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Remembered it?{" "}
          <Link href="/login" className="font-bold text-[#0D9488] dark:text-sky-300 hover:underline">
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  );
}
