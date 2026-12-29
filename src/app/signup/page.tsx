"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import "../login/login.css";

export default function SignUpPage() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (data.get("password") !== data.get("confirm")) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/calling/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: data.get("name"), email: data.get("email"), password: data.get("password") }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await res.json();
      if (!res.ok) setError(result.error || "Unable to create account.");
      else setDone(true);
    } catch { setError("Unable to connect. Please try again."); }
    finally { setBusy(false); }
  }
  return <div className="ks-landing calling sc-login">
    <Link href="/" className="sc-login-back"><ArrowLeft size={17}/> Back to home</Link>
    <main className="sc-login-main"><div className="sc-login-card">
      <div className="sc-login-intro">
        <Image unoptimized src="/images/karya-saarthi-logo.png" alt="Karya Saarthi" width={84} height={84}/>
        <h1>Create account</h1><p>Join your Saarthi Calling workspace.</p>
      </div>
      {done ? <p role="status">Registration received. Workspace access requires administrator approval. If you already have an account, you can sign in below.</p> :
      <form onSubmit={submit}>
        <label htmlFor="signup-name">Full name</label>
        <input id="signup-name" name="name" autoComplete="name" required maxLength={100}/>
        <label htmlFor="signup-email">Work email</label>
        <input id="signup-email" name="email" type="email" autoComplete="email" required maxLength={254}/>
        <label htmlFor="signup-password">Password</label>
        <input id="signup-password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required placeholder="At least 12 characters"/>
        <label htmlFor="signup-confirm">Confirm password</label>
        <input id="signup-confirm" name="confirm" type="password" autoComplete="new-password" required/>
        {error && <p role="alert" className="sc-login-error">{error}</p>}
        <button className="sc-login-submit" disabled={busy}>{busy ? "Creating account…" : "Create account"} <ArrowRight size={19}/></button>
      </form>}
      <p className="sc-login-help">Already have an account? <Link href="/login">Sign in</Link></p>
    </div></main>
  </div>;
}
