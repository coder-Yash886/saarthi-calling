import { BackButton } from "@/components/ui/back-button";
import { Phone, MessageCircle, Layout, Tag, Users, BarChart3, ArrowRight } from "lucide-react";
import Link from "next/link";

const FEATURES = [
  {
    icon: Phone,
    title: "1-Tap Smart Calling & Call Logs",
    desc: "Click-to-call dialer with automatic call duration tracking, disposition tags (Interested, Call Back, Site Visit Scheduled, Not Reachable), and quick notes.",
  },
  {
    icon: MessageCircle,
    title: "Zero-Miss Follow-Up Engine",
    desc: "Today's, overdue, and upcoming reminders with instant WhatsApp template triggers — so no lead ever goes cold.",
  },
  {
    icon: Layout,
    title: "Visual Lead & Deal Pipeline",
    desc: "Kanban and list views across every stage: New Lead → Contacted → Demo/Site Visit → Negotiation → Closed Won.",
  },
  {
    icon: Tag,
    title: "Property / Catalog & Client Matching",
    desc: "Tag client requirements and auto-match them with available listings and services.",
  },
  {
    icon: Users,
    title: "Team & Partner Network Sync",
    desc: "Assign leads to telecallers and agents, track team call performance, and monitor conversion analytics.",
  },
  {
    icon: BarChart3,
    title: "Site & Client Visit Tracking",
    desc: "Schedule field visits, geo-verified check-ins, and track visit-to-deal conversion end to end.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="flex flex-1 w-full min-w-0 max-w-full flex-col bg-background">
      <main className="w-full max-w-full min-w-0 flex-1 px-3 py-12 sm:px-6 sm:py-16 lg:px-12 xl:px-16">
        <BackButton className="mb-8" />
        <div className="w-full min-w-0 max-w-full">
          <div className="text-center mb-12">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-wide text-foreground text-balance">Features</h1>
            <p className="mt-4 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              Everything Saarthi Calling needs to turn calls into closed deals.
            </p>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article
                key={f.title}
                className="group min-w-0 rounded-2xl border border-slate-300/80 dark:border-[#2B4C73] bg-card p-5 shadow-sm sm:p-6 hover:-translate-y-1 hover:shadow-xl hover:border-[#0D9488]/60 dark:hover:border-sky-400/60 transition-all"
              >
                <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600/10 dark:bg-sky-400/15 text-teal-700 dark:text-sky-300 group-hover:bg-[#0D9488] group-hover:text-white group-hover:animate-coin-spin [animation-duration:1.4s] transition-colors">
                  <f.icon className="h-5 w-5" />
                </span>
                <h2 className="break-words text-lg font-extrabold tracking-wide text-foreground">{f.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              </article>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/demo"
              className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#0F766E] hover:from-[#0F766E] hover:to-[#0F2C59] px-5 py-3.5 text-center font-extrabold tracking-wide text-white shadow-lg hover:scale-[1.02] transition-all sm:px-7"
            >
              See it in the Live CRM Demo <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
