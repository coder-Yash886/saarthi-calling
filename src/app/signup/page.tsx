"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, ArrowRight, ArrowLeft, Eye, EyeOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KARYA_SAARTHI_URL } from "@/lib/site";

export default function SignUpPage() {
  const router = useRouter();
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState("");

  const [googleOpen, setGoogleOpen] = React.useState(false);
  const [googleEmail, setGoogleEmail] = React.useState("");
  const [googleError, setGoogleError] = React.useState("");

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email ID.");
      return;
    }
    if (password.length < 6) {
      setError("Please create a password (at least 6 characters).");
      return;
    }
    setError("");
    router.push("/dashboard");
  }

  function handleGoogleContinue(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(googleEmail.trim())) {
      setGoogleError("Please enter a valid Google / Gmail address.");
      return;
    }
    setGoogleError("");
    setGoogleOpen(false);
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
          <h1 className="text-base sm:text-lg font-extrabold tracking-wide text-foreground uppercase mb-5 leading-snug">
            SIGN UP TO ACCESS YOUR SAARTHI CALLING DASHBOARD
          </h1>

          {error && (
            <p role="alert" className="mb-4 rounded-lg border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-700 dark:text-red-300">
              {error}
            </p>
          )}

          <form onSubmit={onSubmit} className="space-y-4" noValidate autoComplete="off">
            <div className="space-y-2">
              <label htmlFor="signup-name" className="text-sm font-bold text-foreground">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <input
                  id="signup-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="off"
                  placeholder="Enter your full name"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="signup-email" className="text-sm font-bold text-foreground">
                Email ID
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="off"
                  placeholder="Enter your email ID"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="signup-pw" className="text-sm font-bold text-foreground">
                Create your password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <input
                  id="signup-pw"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  className={`${inputCls} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full py-3 font-extrabold tracking-wide">
              Create Account <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>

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
                  setGoogleError("");
                  setGoogleOpen(true);
                }}
              >
                <GoogleIcon className="mr-2.5 h-4 w-4" /> Continue with Google
              </Button>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            Powered by{" "}
            <a href={KARYA_SAARTHI_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0D9488] dark:text-sky-300 hover:underline">
              Karya Saarthi
            </a>{" "}
            •{" "}
            <Link href="/terms" className="text-[#0D9488] dark:text-sky-300 hover:underline">Terms</Link> •{" "}
            <Link href="/privacy" className="text-[#0D9488] dark:text-sky-300 hover:underline">Privacy</Link>
          </p>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="text-[#0D9488] dark:text-sky-300 font-bold hover:underline">
            Sign in
          </Link>
        </p>
      </div>

      {googleOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signup-google-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-2xl animate-toast-in">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                  <GoogleIcon className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="signup-google-title" className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Continue with Google
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    Sign up with your Google Workspace or Gmail account
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGoogleOpen(false)}
                aria-label="Close Google modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {googleError && (
              <p role="alert" className="mb-4 rounded-lg border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                {googleError}
              </p>
            )}

            <form onSubmit={handleGoogleContinue} className="space-y-4" autoComplete="off">
              <div className="space-y-1.5">
                <label htmlFor="signup-google-email" className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Gmail Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <input
                    id="signup-google-email"
                    type="email"
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    autoComplete="off"
                    placeholder="you@gmail.com"
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <Button type="button" variant="outline" onClick={() => setGoogleOpen(false)}>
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
