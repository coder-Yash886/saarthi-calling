"use client";

import React from "react";
import { Phone, MessageCircle, Layout, Tag, Users, BarChart3, Upload, MousePointerClick, BellRing, Trophy } from "lucide-react";

const features = [
  {
    icon: Phone,
    title: "1-Tap Smart Calling & Call Logs",
    desc: "Click-to-call dialer with automatic call duration tracking, call disposition tags (Interested, Call Back, Site Visit Scheduled, Not Reachable), and quick voice/text notes.",
  },
  {
    icon: MessageCircle,
    title: "Zero-Miss Follow-Up Engine",
    desc: "Automated Today's Follow-Ups, Overdue, and Upcoming reminders with instant WhatsApp template message triggers.",
  },
  {
    icon: Layout,
    title: "Visual Lead & Deal Pipeline",
    desc: "Kanban & list view stages (New Lead → Contacted → Demo/Site Visit → Negotiation → Closed Won).",
  },
  {
    icon: Tag,
    title: "Property / Catalog & Client Matching",
    desc: "Tag client requirements and auto-match with available listings/services.",
  },
  {
    icon: Users,
    title: "Team & Partner Network Sync",
    desc: "Assign leads to telecallers/agents, track team call performance, and monitor conversion analytics.",
  },
  {
    icon: BarChart3,
    title: "Site & Client Visit Tracking",
    desc: "Schedule field visits, geo-verified check-ins, and track visit-to-deal conversion.",
  },
];

const workflow = [
  { n: "01", icon: Upload, title: "Import Leads", desc: "Upload or sync from your CRM in seconds." },
  { n: "02", icon: MousePointerClick, title: "One-Tap Dial", desc: "Click-to-call with auto disposition tags." },
  { n: "03", icon: BellRing, title: "Auto Follow-Up", desc: "WhatsApp reminders so no lead goes cold." },
  { n: "04", icon: Trophy, title: "Close Deals", desc: "Track the pipeline and win more business." },
];

const orbitPositions = [
  "top-[36px] left-1/2 -translate-x-1/2",
  "right-2 top-1/2 -translate-y-1/2",
  "bottom-[36px] left-1/2 -translate-x-1/2",
  "left-2 top-1/2 -translate-y-1/2",
];

export function Features() {
  return (
    <section className="w-full min-w-0 max-w-full overflow-x-clip bg-muted/40 dark:bg-[#0B192C]">
      <div className="w-full px-4 py-20 sm:px-8 md:py-28 lg:px-12 xl:px-16">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-wide text-foreground text-balance">Everything a telecaller needs</h2>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            From the first dial to the closed deal — calling, follow-ups, and pipeline in one place.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {features.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </div>

        {/* Circular orbital workflow */}
        <div className="mt-24 text-center">
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-wide text-foreground text-balance">Built around your calling workflow</h2>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
            Four steps, one loop — import, dial, follow up, close. Watch it turn below.
          </p>
        </div>

        {/* Mobile / tablet: clean stacked grid */}
        <div className="mt-10 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 min-[1025px]:hidden">
          {workflow.map((s) => (
            <WorkflowCard key={s.n} step={s} />
          ))}
        </div>

        {/* Desktop (1025px+): the 4 step cards slowly orbit the fixed center badge.
            The outer layer carries the orbit; each card counter-rotates so its
            text stays perfectly upright. Hovering any card pauses the loop. */}
        <div
          className="group relative mx-auto mt-12 hidden aspect-square w-full max-w-[580px] min-[1025px]:block"
          aria-label="Workflow: Import Leads, One-Tap Dial, Auto Follow-Up, Close Deals"
        >
          <div className="absolute inset-0 animate-orbit-spin">
            {workflow.map((s, i) => (
              <div key={s.n} className={`absolute ${orbitPositions[i]}`}>
                <div className="animate-orbit-counter">
                  <WorkflowCard step={s} orbit />
                </div>
              </div>
            ))}
          </div>
          <div className="absolute left-1/2 top-1/2 z-10 flex h-32 w-32 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-gradient-to-br from-[#0F2C59] to-[#0D9488] px-3 text-center text-white shadow-2xl dark:from-[#1E3A5F] dark:to-[#0D9488]">
            <Phone className="mb-1 h-6 w-6" />
            <span className="text-xs font-extrabold leading-tight tracking-wide">Saarthi Calling Loop</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function WorkflowCard({ step, orbit = false }: { step: (typeof workflow)[number]; orbit?: boolean }) {
  const Icon = step.icon;
  return (
    <div
      className={`min-w-0 rounded-2xl border border-slate-300/80 dark:border-[#2B4C73] bg-card text-left shadow-sm transition-transform hover:scale-105 ${
        orbit ? "w-44 shrink-0 p-3 shadow-xl" : "p-3.5 sm:p-4"
      }`}
    >
      <span className="text-[11px] font-extrabold tracking-widest text-[#0D9488] dark:text-sky-300">STEP {step.n}</span>
      <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
        <Icon className={`text-teal-700 dark:text-sky-300 ${orbit ? "h-4 w-4" : "h-5 w-5"}`} />
        <h3 className={`font-extrabold tracking-wide text-foreground leading-tight ${orbit ? "text-sm" : ""}`}>{step.title}</h3>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{step.desc}</p>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc }: { icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; title: string; desc: string }) {
  return (
    <div className="group relative min-w-0 rounded-2xl border border-slate-300/80 dark:border-[#2B4C73] bg-card p-5 shadow-sm sm:p-6 hover:border-[#0D9488]/60 dark:hover:border-sky-400/60 hover:-translate-y-1 hover:shadow-xl transition-all">
      <div className="w-11 h-11 rounded-xl bg-teal-600/10 dark:bg-sky-400/15 flex items-center justify-center text-teal-700 dark:text-sky-300 group-hover:bg-[#0D9488] group-hover:text-white group-hover:animate-coin-spin [animation-duration:1.4s] transition-colors mb-4">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mb-2 break-words text-lg font-extrabold tracking-wide text-foreground">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
    </div>
  );
}
