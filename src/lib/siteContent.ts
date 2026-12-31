// Content for the calling site, managed in the CRM (Official Website Admin).
export type CallingLeadTone = "emerald" | "sky" | "rose" | "amber" | "slate";
export type CallingFeatureIcon = "phone" | "message" | "layout" | "tag" | "users" | "chart";
export type CallingWorkflowIcon = "upload" | "click" | "bell" | "trophy";

export type SiteCallingContent = {
  hero: { badge: string; title: string; highlight: string; subtitle: string; ctaLabel: string; ctaHref: string };
  metrics: Array<{ label: string; end: number; decimals: number; prefix: string; suffix: string }>;
  showcaseLeads: Array<{
    name: string;
    phone: string;
    city: string;
    time: string;
    status: string;
    tone: CallingLeadTone;
    note: string;
  }>;
  featuresHeading: { title: string; subtitle: string };
  features: Array<{ icon: CallingFeatureIcon; title: string; desc: string }>;
  workflowHeading: { title: string; subtitle: string };
  workflow: Array<{ icon: CallingWorkflowIcon; title: string; desc: string }>;
};

export const DEFAULT_SITE_CALLING_CONTENT: SiteCallingContent = {
  hero: {
    badge: "Live CRM Demo Available",
    title: "India's Smartest",
    highlight: "1-Tap Calling & Lead Follow-Up CRM",
    subtitle:
      "Close more deals with structured call logging, instant WhatsApp links, and a visual deal pipeline — built for telecallers, agents, and field teams.",
    ctaLabel: "Launch Saarthi Calling Free",
    ctaHref: "/demo",
  },
  metrics: [
    { label: "Leads Managed", end: 12.4, decimals: 1, prefix: "", suffix: "K+" },
    { label: "Calls Connected", end: 48, decimals: 0, prefix: "", suffix: "K+" },
    { label: "Follow-Ups Auto", end: 94, decimals: 0, prefix: "", suffix: "%" },
    { label: "Deals Closed", end: 2.1, decimals: 1, prefix: "₹", suffix: " Cr+" },
  ],
  showcaseLeads: [
    {
      name: "Rajesh Verma",
      phone: "+91 98765 43210",
      city: "Delhi · 2BHK inquiry",
      time: "10:14 AM",
      status: "Interested",
      tone: "emerald",
      note: "Wants a site visit this weekend. Brochure shared on WhatsApp.",
    },
    {
      name: "Priya Sharma",
      phone: "+91 91234 56789",
      city: "Noida · Referral lead",
      time: "10:02 AM",
      status: "Site Visit Scheduled",
      tone: "sky",
      note: "Visit confirmed for tomorrow, 11:00 AM. Budget flexible.",
    },
    {
      name: "Amit Singh",
      phone: "+91 99887 76655",
      city: "Gurgaon · Facebook Ads",
      time: "9:48 AM",
      status: "Not Received",
      tone: "rose",
      note: "Phone switched off. Auto follow-up queued for 12:00 PM.",
    },
    {
      name: "Neha Gupta",
      phone: "+91 98111 22233",
      city: "Delhi · Website lead",
      time: "9:30 AM",
      status: "Call Back",
      tone: "amber",
      note: "Requested a callback after 6 PM. Price discussion pending.",
    },
  ],
  featuresHeading: {
    title: "Everything a telecaller needs",
    subtitle: "From the first dial to the closed deal — calling, follow-ups, and pipeline in one place.",
  },
  features: [
    {
      icon: "phone",
      title: "1-Tap Smart Calling & Call Logs",
      desc: "Click-to-call dialer with automatic call duration tracking, call disposition tags (Interested, Call Back, Site Visit Scheduled, Not Reachable), and quick voice/text notes.",
    },
    {
      icon: "message",
      title: "Zero-Miss Follow-Up Engine",
      desc: "Automated Today's Follow-Ups, Overdue, and Upcoming reminders with instant WhatsApp template message triggers.",
    },
    {
      icon: "layout",
      title: "Visual Lead & Deal Pipeline",
      desc: "Kanban & list view stages (New Lead → Contacted → Demo/Site Visit → Negotiation → Closed Won).",
    },
    {
      icon: "tag",
      title: "Property / Catalog & Client Matching",
      desc: "Tag client requirements and auto-match with available listings/services.",
    },
    {
      icon: "users",
      title: "Team & Partner Network Sync",
      desc: "Assign leads to telecallers/agents, track team call performance, and monitor conversion analytics.",
    },
    {
      icon: "chart",
      title: "Site & Client Visit Tracking",
      desc: "Schedule field visits, geo-verified check-ins, and track visit-to-deal conversion.",
    },
  ],
  workflowHeading: {
    title: "Built around your calling workflow",
    subtitle: "Four steps, one loop — import, dial, follow up, close. Watch it turn below.",
  },
  workflow: [
    { icon: "upload", title: "Import Leads", desc: "Upload or sync from your CRM in seconds." },
    { icon: "click", title: "One-Tap Dial", desc: "Click-to-call with auto disposition tags." },
    { icon: "bell", title: "Auto Follow-Up", desc: "WhatsApp reminders so no lead goes cold." },
    { icon: "trophy", title: "Close Deals", desc: "Track the pipeline and win more business." },
  ],
};

const FEATURE_ICONS = ["phone", "message", "layout", "tag", "users", "chart"] as const;
const WORKFLOW_ICONS = ["upload", "click", "bell", "trophy"] as const;
const LEAD_TONES = ["emerald", "sky", "rose", "amber", "slate"] as const;

/** Validates CRM content before it reaches the page, so partial data can never crash the landing page. */
export function normalizeSiteCallingContent(value: unknown): SiteCallingContent | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, any>;
  const s = (x: unknown): x is string => typeof x === "string";
  const heading = (x: any) => x && s(x.title) && s(x.subtitle);
  const hero = v.hero;
  if (
    !hero ||
    !["badge", "title", "highlight", "subtitle", "ctaLabel", "ctaHref"].every((k) => s(hero[k]))
  ) {
    return null;
  }
  if (
    !Array.isArray(v.metrics) ||
    !v.metrics.every(
      (m: any) =>
        m &&
        s(m.label) &&
        Number.isFinite(Number(m.end)) &&
        Number.isFinite(Number(m.decimals)) &&
        s(m.prefix) &&
        s(m.suffix),
    )
  ) {
    return null;
  }
  if (
    !Array.isArray(v.showcaseLeads) ||
    !v.showcaseLeads.every(
      (l: any) =>
        l &&
        ["name", "phone", "city", "time", "status", "note"].every((k) => s(l[k])) &&
        LEAD_TONES.includes(l.tone),
    )
  ) {
    return null;
  }
  if (!heading(v.featuresHeading) || !heading(v.workflowHeading)) return null;
  if (
    !Array.isArray(v.features) ||
    !v.features.every(
      (f: any) => f && s(f.title) && s(f.desc) && FEATURE_ICONS.includes(f.icon),
    )
  ) {
    return null;
  }
  if (
    !Array.isArray(v.workflow) ||
    !v.workflow.every(
      (w: any) => w && s(w.title) && s(w.desc) && WORKFLOW_ICONS.includes(w.icon),
    )
  ) {
    return null;
  }
  return v as SiteCallingContent;
}
