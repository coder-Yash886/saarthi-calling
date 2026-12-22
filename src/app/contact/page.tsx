"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import { CheckCircle2, Send } from "lucide-react";
import { KARYA_SAARTHI_URL } from "@/lib/site";

export default function Contact() {
  const [submitted, setSubmitted] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [form, setForm] = React.useState({ name: "", email: "", message: "" });

  const inputCls =
    "h-12 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 dark:border-[#2B4C73] dark:focus:border-sky-400 dark:focus:ring-sky-400/30";

  return (
    <div className="flex min-w-0 w-full max-w-full flex-1 flex-col bg-background">
      <main className="flex w-full min-w-0 flex-1 flex-col items-center px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-16 lg:pb-24 lg:pt-20">
        <div className="flex w-full max-w-xl min-w-0 flex-1 flex-col items-center">
          <BackButton className="mb-6 min-h-11 self-start sm:mb-8" />

          <div className="mb-8 w-full text-center sm:mb-10">
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground text-balance sm:text-4xl lg:text-5xl">
              Get in Touch
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Questions about Saarthi Calling? Send a message and our team will get back to you.
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              setSubmitting(true);
              try {
                const res = await fetch("/api/contact", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(form),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                  setError(data.error || "Unable to send your message. Please try again.");
                  return;
                }
                setSubmitted(true);
              } catch {
                setError("Network error while sending your message. Please try again.");
              } finally {
                setSubmitting(false);
              }
            }}
            className="w-full max-w-xl min-w-0 rounded-3xl border border-slate-200 dark:border-[#2B4C73] bg-card/95 p-4 shadow-[0_20px_50px_-12px_rgba(15,44,89,0.18)] backdrop-blur-xl sm:p-8 dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.55)]"
          >
            <div className="mb-5">
              <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">Send us a message</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">Fill in the details below and we&apos;ll reply as soon as we can.</p>
            </div>

            {error && (
              <p role="alert" className="mb-5 rounded-xl border border-red-300 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 dark:border-red-400/40 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </p>
            )}

            <div className="space-y-4 sm:space-y-5">
              <div>
                <label htmlFor="contact-name" className="mb-2 block text-sm font-bold text-foreground">
                  Name
                </label>
                <input
                  id="contact-name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your name"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="mb-2 block text-sm font-bold text-foreground">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@company.com"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="contact-msg" className="mb-2 block text-sm font-bold text-foreground">
                  Message
                </label>
                <textarea
                  id="contact-msg"
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="How can we help?"
                  rows={4}
                  className={`${inputCls} min-h-[120px] resize-y py-3`}
                />
              </div>
              <Button type="submit" disabled={submitting || submitted} className="h-12 w-full text-base">
                {submitted ? (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" /> Message Sent
                  </>
                ) : submitting ? (
                  "Sending..."
                ) : (
                  <>
                    Send Message <Send className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </div>

            {submitted && (
              <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800 animate-toast-in dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" /> Thank you, {form.name.split(" ")[0] || "friend"}! We&apos;ll get back to you soon.
                </p>
              </div>
            )}

            <div className="mt-4 rounded-2xl border-l-4 border-[#0D9488] bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground dark:border-sky-400 dark:bg-[#102A43]/60">
              <span className="font-bold text-foreground">Prefer a callback?</span> Send the form and our team will call you back within one business day. Saarthi Calling is built by{" "}
              <a href={KARYA_SAARTHI_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0D9488] hover:underline dark:text-sky-300">
                Karya Saarthi
              </a>
              .
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}