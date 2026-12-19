"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, ArrowRight, ArrowLeft, Eye, EyeOff, CheckCircle2, KeyRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KARYA_SAARTHI_URL } from "@/lib/site";

export default function LoginPage() {
  const router = useRouter();
  const [loginMethod, setLoginMethod] = React.useState<"password" | "otp">("password");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState("");

  // Inline OTP Login tab state
  const [otpStep, setOtpStep] = React.useState<"email" | "verify">("email");
  const [otpEmail, setOtpEmail] = React.useState("");
  const [otpDigits, setOtpDigits] = React.useState<string[]>(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = React.useState("");
  const [otpTimer, setOtpTimer] = React.useState(30);
  const otpRefs = React.useRef<Array<HTMLInputElement | null>>([]);
  const emailInputRef = React.useRef<HTMLInputElement | null>(null);
  const otpInputRef = React.useRef<HTMLInputElement | null>(null);

  // Gmail mock sign-in modal state
  const [gmailOpen, setGmailOpen] = React.useState(false);
  const [gmailAddress, setGmailAddress] = React.useState("");
  const [gmailError, setGmailError] = React.useState("");

  React.useEffect(() => {
    if (loginMethod !== "otp" || otpStep !== "verify" || otpTimer <= 0) return;
    const t = setInterval(() => setOtpTimer((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [loginMethod, otpStep, otpTimer]);

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }

  function switchMethod(method: "password" | "otp") {
    setLoginMethod(method);
    setError("");
    setOtpError("");
    if (method === "otp") {
      if (!otpEmail && email.trim()) setOtpEmail(email.trim());
      setTimeout(() => otpInputRef.current?.focus(), 50);
    } else {
      setTimeout(() => emailInputRef.current?.focus(), 50);
    }
  }

  function sendOtp() {
    const val = otpEmail.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    const isPhone = /^[+]?[\d\s-]{10,15}$/.test(val);
    if (!isEmail && !isPhone) {
      setOtpError("Please enter a valid work email or mobile number.");
      return;
    }
    setOtpError("");
    setOtpStep("verify");
    setOtpTimer(30);
    setOtpDigits(["", "", "", "", "", ""]);
    setTimeout(() => otpRefs.current[0]?.focus(), 60);
  }

  function handleOtpChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < 5) otpRefs.current[index + 1]?.focus();
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function verifyOtp() {
    if (otpDigits.join("").length !== 6) {
      setOtpError("Please enter the complete 6-digit OTP code.");
      return;
    }
    setOtpError("");
    router.push("/dashboard");
  }

  function handleGmailContinue(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gmailAddress.trim())) {
      setGmailError("Please enter a valid Gmail address.");
      return;
    }
    setGmailError("");
    setGmailOpen(false);
    router.push("/dashboard");
  }
  // Read ?mode=demo / ?reset=success from the URL client-side via an
  // external store (useSearchParams would need a Suspense boundary with
  // cacheComponents on, and setState-in-effect trips the lint rule).
  const search = React.useSyncExternalStore(
    () => () => {},
    () => window.location.search,
    () => "",
  );
  const params = new URLSearchParams(search);
  const resetDone = params.get("reset") === "success";

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid work email.");
      return;
    }
    if (password.length < 1) {
      setError("Please enter your password.");
      return;
    }
    router.push("/dashboard");
  }

  const inputCls =
    "w-full pl-10 pr-3 py-2.5 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent dark:focus:ring-sky-400";

  return (
    <div className="relative flex flex-1 w-full min-w-0 max-w-full items-center justify-center bg-background px-3 py-10 sm:px-4">
      <button
        type="button"
        onClick={handleBack}
        className="absolute top-4 left-4 z-10 inline-flex items-center gap-1.5 text-sm font-bold tracking-wide text-[#0F2C59] dark:text-sky-100 hover:text-[#0D9488] dark:hover:text-sky-300 px-3.5 py-2 rounded-xl border border-slate-300/80 dark:border-[#2B4C73] bg-white/85 dark:bg-[#102A43]/85 backdrop-blur-md shadow-sm hover:shadow-md transition-all cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="w-full max-w-md min-w-0">

        <div className="min-w-0 rounded-3xl border border-slate-300/80 dark:border-[#2B4C73] bg-card/95 backdrop-blur-xl p-5 shadow-[0_20px_50px_-12px_rgba(15,44,89,0.18)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6)] sm:p-8">
          <h2 className="text-xl font-extrabold tracking-wide text-foreground mb-1">Welcome back</h2>
          <p className="text-sm text-muted-foreground mb-4">Sign in to access your Saarthi Calling dashboard.</p>

          {/* Systematic Top Login Method Switcher */}
          <div
            role="tablist"
            aria-label="Login method"
            className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-border bg-muted/60 p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={loginMethod === "password"}
              onClick={() => switchMethod("password")}
              className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                loginMethod === "password"
                  ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Lock className="h-3.5 w-3.5" /> Password Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={loginMethod === "otp"}
              onClick={() => switchMethod("otp")}
              className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                loginMethod === "otp"
                  ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" /> OTP Login
            </button>
          </div>

          {resetDone && (
            <p role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-300 dark:border-emerald-400/40 bg-emerald-50 dark:bg-emerald-500/10 px-3 py-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-200 animate-toast-in">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> Password reset successful — sign in with your new password.
            </p>
          )}

          {loginMethod === "password" ? (
            <>
              {error && (
                <p role="alert" className="mb-4 rounded-lg border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-700 dark:text-red-300">
                  {error}
                </p>
              )}

              <form onSubmit={onSubmit} className="space-y-4" noValidate autoComplete="off">
                <div className="space-y-2">
                  <label htmlFor="login-email" className="text-sm font-bold text-foreground">Enter your email ID</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <input
                      ref={emailInputRef}
                      id="login-email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      type="email"
                      autoComplete="off"
                      placeholder="Enter your email ID"
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label htmlFor="login-pw" className="text-sm font-bold text-foreground">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <input
                      id="login-pw"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      className={`${inputCls} pr-11`}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-3 text-muted-foreground hover:text-foreground">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                  <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                    <input type="checkbox" className="rounded border-input" />
                    Remember me
                  </label>
                  <Link href="/forgot-password" className="text-sm font-bold text-[#0D9488] dark:text-sky-300 hover:underline whitespace-nowrap">
                    Forgot password?
                  </Link>
                </div>
                <Button type="submit" className="w-full py-3 font-extrabold tracking-wide">
                  Sign in <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>
            </>
          ) : (
            <div className="space-y-4">
              {otpError && (
                <p role="alert" className="rounded-lg border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-700 dark:text-red-300">
                  {otpError}
                </p>
              )}

              {otpStep === "email" ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="otp-login-input" className="text-sm font-bold text-foreground">
                      Email or Mobile Number
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <input
                        ref={otpInputRef}
                        id="otp-login-input"
                        type="text"
                        value={otpEmail}
                        onChange={(e) => setOtpEmail(e.target.value)}
                        autoComplete="off"
                        placeholder="support@karyasaarthi.com or +91 98765 43210"
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <Button type="button" onClick={sendOtp} className="w-full py-3 font-extrabold tracking-wide">
                    Send OTP <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-muted-foreground">
                    Enter the 6-digit code sent to <span className="font-bold text-foreground">{otpEmail}</span>
                  </p>
                  <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        autoComplete="off"
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        aria-label={`OTP digit ${idx + 1}`}
                        className="h-12 w-10 sm:w-12 rounded-xl border border-input bg-background text-center text-lg font-extrabold text-foreground focus:outline-none focus:ring-2 focus:ring-accent dark:focus:ring-sky-400"
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep("email");
                        setOtpError("");
                      }}
                      className="font-semibold text-[#0D9488] dark:text-sky-300 hover:underline"
                    >
                      Change email / phone
                    </button>
                    {otpTimer > 0 ? (
                      <span>Resend in {otpTimer}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setOtpTimer(30);
                          setOtpDigits(["", "", "", "", "", ""]);
                          setOtpError("");
                          otpRefs.current[0]?.focus();
                        }}
                        className="font-bold text-[#0D9488] dark:text-sky-300 hover:underline"
                      >
                        Resend OTP
                      </button>
                    )}
                  </div>
                  <Button type="button" onClick={verifyOtp} className="w-full py-3 font-extrabold tracking-wide">
                    Verify &amp; Sign In <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="mt-6">
            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-border" />
              <span className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Or continue with</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="mt-4">
              <Button
                type="button"
                variant="outline"
                className="w-full min-w-0 py-2.5 font-bold transition-all hover:bg-slate-100 hover:border-slate-400 dark:hover:bg-sky-500/15 dark:hover:border-sky-400"
                onClick={() => {
                  setGmailError("");
                  setGmailOpen(true);
                }}
              >
                <GoogleIcon className="mr-2.5 h-4 w-4" /> Continue with Google
              </Button>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            Powered by{" "}
            <a href={KARYA_SAARTHI_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0D9488] dark:text-sky-300 hover:underline hover:text-emerald-600 dark:hover:text-sky-200 transition-colors">
              Karya Saarthi
            </a>{" "}
            •{" "}
            <Link href="/terms" className="text-[#0D9488] dark:text-sky-300 hover:underline">Terms</Link> •{" "}
            <Link href="/privacy" className="text-[#0D9488] dark:text-sky-300 hover:underline">Privacy</Link>
          </p>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          New to Saarthi Calling?{" "}
          <Link href="/signup" className="text-[#0D9488] dark:text-sky-300 font-bold hover:underline">
            Create your account
          </Link>
        </p>
      </div>

      {/* Gmail Mock Sign-In Modal */}
      {gmailOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gmail-modal-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-2xl animate-toast-in">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                  <GoogleIcon className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="gmail-modal-title" className="text-lg font-extrabold text-foreground">
                    Continue with Google
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Sign in with your Google Workspace or Gmail account
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGmailOpen(false)}
                aria-label="Close Gmail modal"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {gmailError && (
              <p role="alert" className="mb-4 rounded-lg border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                {gmailError}
              </p>
            )}

            <form onSubmit={handleGmailContinue} className="space-y-4" autoComplete="off">
              <div className="space-y-1.5">
                <label htmlFor="gmail-input" className="text-sm font-bold text-foreground">
                  Gmail Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <input
                    id="gmail-input"
                    type="email"
                    value={gmailAddress}
                    onChange={(e) => setGmailAddress(e.target.value)}
                    autoComplete="off"
                    placeholder="you@gmail.com"
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <Button type="button" variant="outline" onClick={() => setGmailOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Continue <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function GoogleIcon({ className = "" }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
    </svg>
  );
}
