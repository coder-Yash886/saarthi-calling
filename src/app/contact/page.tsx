"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import { Mail, Phone, MapPin, CheckCircle2, Send } from "lucide-react";
import { SUPPORT_PHONE, SUPPORT_PHONE_HREF, SUPPORT_EMAIL, KARYA_SAARTHI_URL } from "@/lib/site";

export default function Contact() {
  const [submitted, setSubmitted] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [form, setForm] = React.useState({ name: "", email: "", message: "" });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSubmitted(false);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to send message. Please try again.");
      } else {
        setSubmitted(true);
        setForm({ name: "", email: "", message: "" });
      }
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "w-full px-3 py-2.5 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent dark:focus:ring-sky-400";

  return (
    <div className="flex flex-1 flex-col bg-background w-full">
      <main className="flex-1 px-4 py-12 sm:px-8 sm:py-16 lg:px-12 xl:px-16">
        <div className="w-full">
          <BackButton className="mb-8" />
          <div className="text-center mb-12">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-wide text-foreground text-balance">Get in Touch</h1>
            <p className="mt-4 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              Questions about Saarthi Calling? Call us, email us, or drop a message — we reply fast.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 md:gap-8">
            <div className="rounded-3xl border border-slate-300/80 dark:border-[#2B4C73] bg-card/90 backdrop-blur p-6 sm:p-8 shadow-lg">
              <h2 className="text-lg font-extrabold tracking-wide text-foreground mb-6">Contact Details</h2>
              <div className="space-y-4">
                <ContactInfo icon={<Mail className="h-5 w-5" />} label="Email" value={SUPPORT_EMAIL} href={`mailto:${SUPPORT_EMAIL}`} />
                <ContactInfo icon={<Phone className="h-5 w-5" />} label="Phone" value={SUPPORT_PHONE} href={SUPPORT_PHONE_HREF} />
                <ContactInfo icon={<MapPin className="h-5 w-5" />} label="Office" value="Karya Saarthi HQ, Delhi, India" />
              </div>
              <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
                Prefer a callback? Send the form and our team will call you back within one business day. Saarthi Calling is built by{" "}
                <a href={KARYA_SAARTHI_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0D9488] dark:text-sky-300 hover:underline">
                  Karya Saarthi
                </a>
                .
              </p>
            </div>

            <form
              className="space-y-4 rounded-3xl border border-slate-300/80 dark:border-[#2B4C73] bg-card/90 backdrop-blur p-6 sm:p-8 shadow-lg"
              onSubmit={handleSubmit}
            >
              <h2 className="text-lg font-extrabold tracking-wide text-foreground mb-2">Send us a message</h2>
              <div className="space-y-4">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-bold text-foreground mb-1.5">Name</label>
                  <input id="contact-name" required maxLength={100} value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setSubmitted(false); }} placeholder="Your name" className={inputCls} />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-bold text-foreground mb-1.5">Email</label>
                  <input id="contact-email" type="email" required maxLength={254} value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setSubmitted(false); }} placeholder="name@company.com" className={inputCls} />
                </div>
                <div>
                  <label htmlFor="contact-msg" className="block text-sm font-bold text-foreground mb-1.5">Message</label>
                  <textarea id="contact-msg" required minLength={5} maxLength={4000} value={form.message} onChange={(e) => { setForm({ ...form, message: e.target.value }); setSubmitted(false); }} placeholder="How can we help?" rows={4} className={inputCls} />
                </div>
                <Button type="submit" disabled={busy || submitted} className="w-full py-3 font-extrabold tracking-wide">
                  {busy ? (
                    <>Sending…</>
                  ) : submitted ? (
                    <>
                      <CheckCircle2 className="mr-2 h-4 w-4" /> Message Sent
                    </>
                  ) : (
                    <>
                      Send Message <Send className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
              {error && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-400/30">
                  <p className="text-sm font-semibold text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}
              {submitted && (
                <div role="status" className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-400/30 animate-toast-in">
                  <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" /> Thank you, {form.name.split(" ")[0] || "friend"}! We&apos;ll get back to you soon.
                  </p>
                </div>
              )}
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

function ContactInfo({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: string; href?: string }) {
  const cls =
    "flex items-center gap-3 p-3.5 rounded-xl border border-slate-300/70 dark:border-[#2B4C73] bg-muted/40 dark:bg-[#102A43]/60 hover:border-[#0D9488] dark:hover:border-sky-300 transition-colors";
  const inner = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-600/10 dark:bg-sky-400/15 text-teal-700 dark:text-sky-300">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] font-extrabold text-muted-foreground uppercase tracking-wider">{label}</span>
        <span className="block truncate text-sm font-bold text-foreground">{value}</span>
      </span>
    </>
  );
  return href ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
