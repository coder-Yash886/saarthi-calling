"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const SHOWCASE_LEADS = [
  { name: "Rajesh Verma", phone: "+91 98765 43210", city: "Delhi · 2BHK inquiry", time: "10:14 AM", status: "Interested", pill: "bg-emerald-600 text-white", note: "Wants a site visit this weekend. Brochure shared on WhatsApp." },
  { name: "Priya Sharma", phone: "+91 91234 56789", city: "Noida · Referral lead", time: "10:02 AM", status: "Site Visit Scheduled", pill: "bg-sky-600 text-white", note: "Visit confirmed for tomorrow, 11:00 AM. Budget flexible." },
  { name: "Amit Singh", phone: "+91 99887 76655", city: "Gurgaon · Facebook Ads", time: "9:48 AM", status: "Not Received", pill: "bg-rose-600 text-white", note: "Phone switched off. Auto follow-up queued for 12:00 PM." },
  { name: "Neha Gupta", phone: "+91 98111 22233", city: "Delhi · Website lead", time: "9:30 AM", status: "Call Back", pill: "bg-amber-500 text-slate-950", note: "Requested a callback after 6 PM. Price discussion pending." },
] as const;

const METRICS = [
  { label: "Leads Managed", end: 12.4, decimals: 1, suffix: "K+" },
  { label: "Calls Connected", end: 48, decimals: 0, suffix: "K+" },
  { label: "Follow-Ups Auto", end: 94, decimals: 0, suffix: "%" },
  { label: "Deals Closed", end: 2.1, decimals: 1, prefix: "₹", suffix: " Cr+" },
];

function CountUp({ end, decimals = 0, prefix = "", suffix = "" }: { end: number; decimals?: number; prefix?: string; suffix?: string }) {
  const [value, setValue] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const duration = 1600;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(end * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [end]);
  return (
    <span className="tabular-nums">
      {prefix}
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}

function LeadFlipShowcase() {
  const [[index, direction], setIndex] = React.useState<[number, number]>([0, 1]);
  const [paused, setPaused] = React.useState(false);

  const go = React.useCallback((dir: number) => {
    setIndex(([i]) => [(i + dir + SHOWCASE_LEADS.length) % SHOWCASE_LEADS.length, dir]);
  }, []);

  React.useEffect(() => {
    if (paused) return;
    const t = setInterval(() => go(1), 4000);
    return () => clearInterval(t);
  }, [paused, go]);

  const lead = SHOWCASE_LEADS[index];

  return (
    <div
      className="relative mx-auto w-full max-w-2xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="perspective-1000">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.article
            key={index}
            custom={direction}
            initial={{ rotateY: direction > 0 ? 72 : -72, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            exit={{ rotateY: direction > 0 ? -72 : 72, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 0.9, 0.3, 1] }}
            className="preserve-3d rounded-3xl border border-slate-300/80 dark:border-[#2B4C73] bg-card p-5 sm:p-7 shadow-2xl text-left"
          >
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0F2C59] to-[#0D9488] dark:from-sky-500 dark:to-teal-500 text-white font-extrabold">
                  {lead.name.split(" ").map((n) => n[0]).join("")}
                </span>
                <div className="min-w-0">
                  <h3 className="font-extrabold tracking-wide text-foreground truncate">{lead.name}</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground truncate">{lead.city}</p>
                </div>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold tracking-wide ${lead.pill}`}>{lead.status}</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{lead.note}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <span className="inline-flex min-w-0 items-center gap-1.5 break-words text-sm font-bold text-foreground">
                <Phone className="h-4 w-4 text-accent dark:text-sky-300" /> {lead.phone}
              </span>
              <span className="text-xs font-semibold text-muted-foreground">Last call {lead.time}</span>
              <Link href="/demo" className="ml-auto inline-flex items-center gap-1 text-sm font-extrabold text-[#0D9488] dark:text-sky-300 hover:underline">
                Try in Live Demo <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>

      <div className="mt-5 flex items-center justify-center gap-3">
        <button
          onClick={() => go(-1)}
          aria-label="Previous lead"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-slate-300 dark:border-[#2B4C73] bg-card text-foreground hover:border-[#0D9488] hover:text-[#0D9488] dark:hover:border-sky-300 dark:hover:text-sky-300 transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex gap-2">
          {SHOWCASE_LEADS.map((l, i) => (
            <button
              key={l.name}
              onClick={() => setIndex([i, i >= index ? 1 : -1])}
              aria-label={`Show ${l.name}`}
              aria-current={i === index}
              className={`h-2.5 rounded-full transition-all ${i === index ? "w-7 bg-[#0D9488] dark:bg-sky-300" : "w-2.5 bg-slate-300 dark:bg-[#2B4C73] hover:bg-slate-400"}`}
            />
          ))}
        </div>
        <button
          onClick={() => go(1)}
          aria-label="Next lead"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-slate-300 dark:border-[#2B4C73] bg-card text-foreground hover:border-[#0D9488] hover:text-[#0D9488] dark:hover:border-sky-300 dark:hover:text-sky-300 transition-colors"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-background">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f2c590d_1px,transparent_1px),linear-gradient(to_bottom,#0f2c590d_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#38bdf812_1px,transparent_1px),linear-gradient(to_bottom,#38bdf812_1px,transparent_1px)] bg-[size:36px_36px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(56,189,248,0.10),transparent)]" />
      </div>

      <div className="relative z-10 w-full px-4 py-16 sm:px-8 sm:py-24 md:py-28 lg:px-12 xl:px-16">
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
          <div className="lg:col-span-7 text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 dark:bg-[#102A43] px-4 py-1.5 text-xs font-extrabold text-accent dark:text-sky-300 uppercase tracking-wider mb-6 border border-primary/20 dark:border-[#2B4C73]">
              Live CRM Demo Available
            </span>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-wide text-foreground text-balance leading-[1.08]">
              India&apos;s Smartest <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent via-highlight to-primary dark:from-sky-300 dark:via-teal-300 dark:to-amber-300">
                1-Tap Calling &amp; Lead Follow-Up CRM
              </span>
            </h1>
            <p className="mt-6 text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto lg:mx-0 leading-relaxed">
              Close more deals with click-to-call dialing, automated WhatsApp follow-ups,
              and a visual deal pipeline — built for telecallers, agents, and field teams.
            </p>
            <div className="mt-10 flex justify-center lg:justify-start">
              <Link href="/demo" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto px-8 py-4 text-base font-extrabold tracking-wide shadow-lg shadow-emerald-500/25">
                  Launch Saarthi Calling Free <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Side: Expanded Circular 3D Video Showcase */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative h-72 w-72 sm:h-80 sm:w-80 lg:h-96 lg:w-96 rounded-full p-2 bg-gradient-to-tr from-[#0D9488]/40 via-[#38BDF8]/30 to-[#F59E0B]/40 shadow-[0_24px_60px_-15px_rgba(15,44,89,0.28)] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)] ring-1 ring-slate-200 dark:ring-[#2B4C73]">
              <div className="relative h-full w-full overflow-hidden rounded-full border-4 border-white dark:border-[#0F243E] bg-slate-950">
                <video
                  src="/hero-showcase.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-full object-cover scale-[1.12] origin-top-left transition-all duration-500 brightness-110 contrast-95 dark:brightness-95 dark:contrast-105"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-14 sm:mt-16">
          <LeadFlipShowcase />
        </div>

        {/* Animated metrics ticker — glides horizontally, pauses on hover */}
        <div className="relative mt-14 overflow-hidden" aria-label="Key metrics">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-background to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-background to-transparent" />
          <div className="animate-marquee flex w-max gap-4 pr-4">
            {[...METRICS, ...METRICS].map((stat, i) => (
              <div
                key={`${stat.label}-${i}`}
                aria-hidden={i >= METRICS.length}
                className="flex min-w-[220px] sm:min-w-[260px] flex-col items-center rounded-2xl border border-slate-300/80 dark:border-[#2B4C73] bg-card/80 backdrop-blur px-6 py-5 shadow-sm"
              >
                <div className="text-3xl font-extrabold tracking-wide text-foreground">
                  <CountUp end={stat.end} decimals={stat.decimals} prefix={stat.prefix ?? ""} suffix={stat.suffix} />
                </div>
                <div className="mt-1 text-[11px] font-extrabold text-muted-foreground uppercase tracking-[0.18em]">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
