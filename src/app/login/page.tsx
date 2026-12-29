"use client";

import { useSignedIn } from "@/components/landing/SessionLink";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, CheckCircle2, Smartphone } from "lucide-react";
import { SUPPORT_EMAIL } from "@/lib/site";
import "./login.css";

export default function LoginPage() {
  const router = useRouter();
  const signed = useSignedIn();
  useEffect(() => { if (signed) router.replace("/dashboard"); }, [signed, router]);
  const [email, setEmail] = useState("");
  const [busy,setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [provider, setProvider] = useState("");
  const [otpMode, setOtpMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [error, setError] = useState("");
  const search = useSyncExternalStore(() => () => {}, () => window.location.search, () => "");
  const params = new URLSearchParams(search);
  const resetDone = params.get("reset") === "success";
  const oauthError = params.get("error");
  const oauthMessage =
    oauthError === "pending_approval"
      ? "Your Google account was registered and is awaiting administrator approval."
      : oauthError === "google_unavailable"
        ? "Google sign-in is not configured on this server."
        : oauthError === "google_failed"
          ? "Google sign-in could not be completed. Please try again."
          : "";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid work email.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const result = await fetch("/api/calling/session", {signal:AbortSignal.timeout(15000),method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:email.trim(),password})});
      if (result.ok) router.replace("/dashboard");
      else {
        const data = await result.json().catch(() => ({}));
        setError(
          result.status === 401
            ? "Email or password is incorrect."
            : data.error || "Sign-in unavailable. Please try again.",
        );
      }
    } catch { setError("Unable to connect. Please try again."); } finally { setBusy(false); }
  }

  async function sendOtp() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid work email.");
      return;
    }
    setOtpBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", email: email.trim() }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error || "Unable to send OTP.");
      else setOtpSent(true);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setOtpBusy(false);
    }
  }

  async function verifyOtpLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError("Enter the 6-digit verification code.");
      return;
    }
    setOtpBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", email: email.trim(), code: otpCode.trim() }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) router.replace("/dashboard");
      else setError(data.error || "Invalid or expired verification code.");
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setOtpBusy(false);
    }
  }

  return <div className="ks-landing calling sc-login">
    <Link href="/" className="sc-login-back"><ArrowLeft size={17}/> Back to home</Link>
    <main className="sc-login-main">
      <div className="sc-login-card">
        <div className="sc-login-intro">
          <Image unoptimized src="/images/karya-saarthi-logo.png" alt="Karya Saarthi" width={84} height={84}/>
          <h1>Welcome back</h1>
          <p>Sign in to your Saarthi Calling workspace.</p>
        </div>
        {resetDone && <p className="sc-login-status" role="status"><CheckCircle2 size={18}/> Password reset successful.</p>}
        {oauthMessage && !error && <p className="sc-login-error" role="alert">{oauthMessage}</p>}
        <a className="sc-google-button" href="/api/auth/google" style={{ textDecoration: "none" }}>
          <svg className="sc-google-icon" aria-hidden="true" viewBox="0 0 48 48" width="20" height="20">
            <path fill="#4285F4" d="M43.6 24.5c0-1.5-.1-3-.4-4.4H24v8.3h11c-.5 2.7-2 5-4.3 6.5v5.4h7c4.1-3.8 5.9-9.1 5.9-15.8z"/>
            <path fill="#34A853" d="M24 44c5.5 0 10.2-1.8 13.6-4.9l-7-5.4c-1.8 1.2-4.1 1.9-6.6 1.9-5.3 0-9.8-3.6-11.4-8.5H5.4v5.6C8.8 39.4 15.8 44 24 44z"/>
            <path fill="#FBBC05" d="M12.6 27.1a12 12 0 0 1 0-7.2v-5.6H5.4a20 20 0 0 0 0 18.4z"/>
            <path fill="#EA4335" d="M24 11.4c3 0 5.6 1 7.8 3.1l6-6C34.2 5.2 29.5 3 24 3 15.8 3 8.8 7.6 5.4 14.3l7.2 5.6c1.6-4.9 6.1-8.5 11.4-8.5z"/>
          </svg> Continue with Google
        </a>
        <div className="sc-login-divider"><span>or</span></div>
        <form onSubmit={submit} noValidate>
          <label htmlFor="login-email">Work email</label>
          <input id="login-email" type="email" autoComplete="email" placeholder="name@company.com" value={email} onChange={e=>setEmail(e.target.value)} required/>
          <label htmlFor="login-pw">Password</label>
          <div className="sc-password">
            <input id="login-pw" type={visible ? "text" : "password"} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required/>
            <button type="button" onClick={()=>setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"}>{visible ? <EyeOff size={19}/> : <Eye size={19}/>}</button>
          </div>
          <Link className="sc-forgot" href="/forgot-password">Forgot password?</Link>
          {!otpMode && error && <p className="sc-login-error" role="alert">{error}</p>}
          <button className="sc-login-submit" disabled={busy} type="submit">{busy ? "Signing in…" : "Sign in"} <ArrowRight size={19}/></button>
        </form>
        <div className="sc-login-methods">
          <div className="sc-login-divider"><span>More sign-in options</span></div>
          <div className="sc-provider-grid">
            <button type="button" onClick={()=>setProvider("WhatsApp")}><svg className="sc-whatsapp-icon" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="#25D366"><path d="M20.5 3.5A11.8 11.8 0 0 0 1.9 17.7L.3 23.6l6-1.6A11.8 11.8 0 0 0 20.5 3.5ZM12 20.4c-1.8 0-3.6-.5-5.2-1.4l-.4-.2-3.5.9.9-3.4-.3-.5A9.7 9.7 0 1 1 12 20.4Zm5.3-7.3c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.2l-1 1.1c-.2.2-.4.3-.7.1-1.8-.9-3-1.6-4.2-3.7-.3-.5.3-.5.9-1.7.1-.2.1-.4 0-.6L8.5 5.4c-.3-.6-.6-.5-.8-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.3 1.4 3.5c.1.2 2.4 3.7 5.9 5.2 2.2.9 3.1 1 4.2.8 1.1-.2 2.1-.9 2.4-1.7.3-.8.3-1.5.2-1.7-.1-.1-.4-.2-.8-.4Z"/></svg> WhatsApp</button>
            <button type="button" onClick={()=>{ setProvider(""); setError(""); setOtpMode((v)=>!v); }}><Smartphone size={20}/> {otpMode ? "Password login" : "OTP login"}</button>
          </div>
          {otpMode && (
            <form onSubmit={verifyOtpLogin} style={{ marginTop: 12 }}>
              <label htmlFor="otp-email">Work email</label>
              <input
                id="otp-email"
                type="email"
                value={email}
                onChange={e=>{ setEmail(e.target.value); setOtpSent(false); setOtpCode(""); setError(""); }}
                placeholder="name@company.com"
                required
              />
              {!otpSent ? (
                <>
                  {otpMode && error && <p className="sc-login-error" role="alert" style={{ marginTop: 10 }}>{error}</p>}
                  <button className="sc-login-submit" type="button" disabled={otpBusy} onClick={sendOtp} style={{ marginTop: 10 }}>
                    {otpBusy ? "Sending code…" : "Send 6-digit code"} <ArrowRight size={19}/>
                  </button>
                </>
              ) : (
                <>
                  <label htmlFor="otp-code" style={{ marginTop: 10 }}>6-digit verification code</label>
                  <input id="otp-code" inputMode="numeric" maxLength={6} value={otpCode} onChange={e=>setOtpCode(e.target.value.replace(/\D/g, ""))} placeholder="123456" required />
                  {otpMode && error && <p className="sc-login-error" role="alert" style={{ marginTop: 10 }}>{error}</p>}
                  <button className="sc-login-submit" type="submit" disabled={otpBusy} style={{ marginTop: 10 }}>
                    {otpBusy ? "Verifying…" : "Verify & Sign in"} <ArrowRight size={19}/>
                  </button>
                  <button
                    type="button"
                    disabled={otpBusy}
                    onClick={sendOtp}
                    style={{ marginTop: 8, background: "transparent", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600 }}
                  >
                    Resend code
                  </button>
                </>
              )}
            </form>
          )}
          {provider && <p role="status" className="sc-provider-status">
            {provider} sign-in isn’t connected yet. Please use your work email and password or contact support.
          </p>}
        </div>
        <p className="sc-login-help">New to Saarthi Calling? <Link href="/signup">Create account</Link><br/>
          <a href={`mailto:${SUPPORT_EMAIL}`}>Contact support</a><br/>Your Trusted Work Companion</p>
      </div>
    </main>
  </div>;
}
