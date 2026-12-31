"use client";

import React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { BackButton } from "@/components/ui/back-button";
import { Upload, MousePointerClick, BellRing, Trophy, ChevronLeft, ChevronRight, CheckCircle2, ArrowRight } from "lucide-react";

const STEPS = [
  {
    n: "01",
    icon: Upload,
    title: "Import Leads",
    tagline: "Bring every enquiry into one list",
    desc: "Upload a spreadsheet, paste leads from your CRM, or sync campaigns. Duplicates are flagged automatically so your team never calls the same person twice.",
    points: ["CSV / Excel import in seconds", "Duplicate detection & merge", "Source tagging (Website, Ads, Referral…)"],
  },
  {
    n: "02",
    icon: MousePointerClick,
    title: "One-Tap Dial",
    tagline: "Click to call, tag the outcome",
    desc: "Tap any lead to dial instantly. Every call is logged with duration, and one tap tags the outcome — Interested, Call Back, Site Visit Scheduled, or Not Reachable.",
    points: ["Copy phone numbers & call from your phone", "Structured call outcome & duration logging", "Disposition tags on every call"],
  },
  {
    n: "03",
    icon: BellRing,
    title: "Auto Follow-Up",
    tagline: "No lead goes cold again",
    desc: "Today's, overdue, and upcoming follow-ups surface automatically. Send a WhatsApp template with one tap so the conversation keeps moving.",
    points: ["Overdue follow-up alerts", "1-tap WhatsApp templates", "Zero-miss reminder engine"],
  },
  {
    n: "04",
    icon: Trophy,
    title: "Close Deals",
    tagline: "Watch the pipeline fill up",
    desc: "Move leads through New → Contacted → Site Visit → Negotiation → Closed Won. Your conversion rate shows exactly where deals are won and lost.",
    points: ["Visual deal pipeline", "Visit-to-deal conversion tracking", "Team performance analytics"],
  },
];

export default function HowItWorks() {
  const [[index, direction], setIndex] = React.useState<[number, number]>([0, 1]);

  const go = (dir: number) => setIndex(([i]) => [Math.min(STEPS.length - 1, Math.max(0, i + dir)), dir]);
  const step = STEPS[index];
  const Icon = step.icon;

  return (
    <div className="flex flex-1 w-full min-w-0 max-w-full flex-col bg-background">
      <main className="w-full max-w-full min-w-0 flex-1 px-3 py-10 sm:px-6 sm:py-16 lg:px-12 xl:px-16">
        <div className="w-full min-w-0 max-w-full">
          <BackButton className="mb-8" />
          <div className="text-center mb-10 sm:mb-14">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-wide text-foreground text-balance">How It Works</h1>
            <p className="mt-4 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              From first dial to closed deal in four steps — flip through the playbook.
            </p>
          </div>

          {/* Step chips (also act as page selector) */}
          <div className="mb-8 flex flex-wrap justify-center gap-2">
            {STEPS.map((s, i) => (
              <button
                key={s.n}
                onClick={() => setIndex([i, i >= index ? 1 : -1])}
                aria-current={i === index}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-extrabold tracking-wide border-2 transition-all ${
                  i === index
                    ? "border-[#0D9488] bg-[#0D9488] text-white dark:border-sky-400 dark:bg-sky-400 dark:text-[#0B192C]"
                    : "border-slate-300 dark:border-[#2B4C73] bg-card text-foreground hover:border-[#0D9488] dark:hover:border-sky-300"
                }`}
              >
                {s.n} · {s.title}
              </button>
            ))}
          </div>

          {/* 3D page-flip book */}
          <div className="perspective-1000 mx-auto max-w-3xl">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.article
                key={index}
                custom={direction}
                initial={{ rotateY: direction > 0 ? 78 : -78, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: direction > 0 ? -78 : 78, opacity: 0 }}
                transition={{ duration: 0.5, ease: [0.22, 0.9, 0.3, 1] }}
                className="preserve-3d relative overflow-hidden rounded-3xl border border-slate-300/80 dark:border-[#2B4C73] bg-card p-4 shadow-2xl sm:p-10"
                style={{ transformOrigin: direction > 0 ? "left center" : "right center" }}
              >
                <span className="pointer-events-none absolute -right-2 top-2 select-none text-[120px] sm:text-[170px] font-black leading-none text-slate-900/5 dark:text-white/5">
                  {step.n}
                </span>
                <div className="relative">
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F2C59] to-[#0D9488] dark:from-sky-500 dark:to-teal-500 text-white shadow-lg animate-coin-spin [animation-duration:8s]">
                    <Icon className="h-7 w-7" />
                  </span>
                  <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.2em] text-[#0D9488] dark:text-sky-300">Step {step.n} of 04</p>
                  <h2 className="mt-1.5 text-2xl sm:text-4xl font-extrabold tracking-wide text-foreground">{step.title}</h2>
                  <p className="mt-1 text-base sm:text-lg font-bold text-muted-foreground">{step.tagline}</p>
                  <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted-foreground">{step.desc}</p>
                  <ul className="mt-6 space-y-2.5">
                    {step.points.map((p) => (
                      <li key={p} className="flex items-start gap-2.5 text-sm sm:text-[15px] font-semibold text-foreground">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488] dark:text-sky-300" /> {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.article>
            </AnimatePresence>
          </div>

          {/* Progress + controls */}
          <div className="mx-auto mt-8 max-w-3xl">
            <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-[#1E3A5F]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0D9488] to-amber-500 dark:from-sky-400 dark:to-teal-300 transition-all duration-500"
                style={{ width: `${((index + 1) / STEPS.length) * 100}%` }}
              />
            </div>
            <div className="mt-5 flex min-w-0 flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => go(-1)}
                disabled={index === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-300 dark:border-[#2B4C73] bg-card px-4 py-2.5 text-sm font-extrabold tracking-wide text-foreground transition-all hover:border-[#0D9488] disabled:opacity-40 disabled:pointer-events-none"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              {index === STEPS.length - 1 ? (
                <Link
                  href="/login?mode=demo"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-2.5 text-sm font-extrabold tracking-wide text-white shadow-lg hover:scale-[1.02] transition-transform"
                >
                  Try it free <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <span className="min-w-0 shrink text-center text-sm font-bold text-muted-foreground tabular-nums">Page {index + 1} / {STEPS.length}</span>
              )}
              <button
                onClick={() => go(1)}
                disabled={index === STEPS.length - 1}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2C59] dark:bg-sky-400 px-4 py-2.5 text-sm font-extrabold tracking-wide text-white dark:text-[#0B192C] transition-all hover:opacity-90 disabled:opacity-40 disabled:pointer-events-none"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
