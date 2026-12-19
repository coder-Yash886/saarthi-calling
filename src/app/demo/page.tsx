"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import { Phone, MessageCircle, Filter, Clock, CheckCircle2, Search, UserPlus, X, PhoneCall, TrendingUp } from "lucide-react";

interface DemoLead {
  id: string;
  name: string;
  phone: string;
  status: string;
  disposition: string | null;
  city: string;
}

const INITIAL_LEADS: DemoLead[] = [
  { id: "L-1001", name: "Rajesh Verma", phone: "+91 98765 43210", status: "contacted", disposition: "callback", city: "Delhi" },
  { id: "L-1002", name: "Priya Sharma", phone: "+91 91234 56789", status: "site-visit", disposition: "site-visit-scheduled", city: "Noida" },
  { id: "L-1003", name: "Amit Singh", phone: "+91 99887 76655", status: "new", disposition: null, city: "Gurgaon" },
  { id: "L-1004", name: "Neha Gupta", phone: "+91 98111 22233", status: "negotiation", disposition: "interested", city: "Delhi" },
  { id: "L-1005", name: "Vikram Joshi", phone: "+91 97766 55443", status: "not-reachable", disposition: "not-reachable", city: "Pune" },
  { id: "L-1006", name: "Sana Malik", phone: "+91 96543 21098", status: "closed-won", disposition: "closed-won", city: "Delhi" },
];

const statusLabels: Record<string, string> = {
  all: "All",
  new: "New Lead",
  contacted: "Contacted",
  "site-visit": "Site Visit",
  negotiation: "Negotiation",
  "closed-won": "Closed Won",
  "closed-lost": "Closed Lost",
  "not-reachable": "Not Reachable",
};

/* Solid, high-contrast badges — legible on white AND ocean-blue in both themes. */
const statusColors: Record<string, string> = {
  new: "bg-slate-500 text-white",
  contacted: "bg-blue-600 text-white",
  "site-visit": "bg-amber-500 text-slate-950",
  negotiation: "bg-purple-600 text-white",
  "closed-won": "bg-emerald-600 text-white",
  "closed-lost": "bg-red-600 text-white",
  "not-reachable": "bg-rose-600 text-white",
};

const FILTERS = ["all", "new", "contacted", "site-visit", "negotiation", "closed-won"];
const ADDABLE_STATUSES = ["new", "contacted", "site-visit", "negotiation"] as const;

function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [display, setDisplay] = React.useState(0);
  const prevRef = React.useRef(0);

  React.useEffect(() => {
    const from = prevRef.current;
    const start = performance.now();
    const duration = 900;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const current = Math.round(from + (value - from) * eased);
      setDisplay(current);
      prevRef.current = current;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span className="tabular-nums">
      {display}
      {suffix}
    </span>
  );
}

export default function DemoPage() {
  const [leads, setLeads] = React.useState<DemoLead[]>(INITIAL_LEADS);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [activeCall, setActiveCall] = React.useState<{ id: string; name: string; phone: string } | null>(null);
  const [callSeconds, setCallSeconds] = React.useState(0);
  const [callLog, setCallLog] = React.useState<string[]>([]);
  const [callsToday, setCallsToday] = React.useState(42);
  const [dialNumber, setDialNumber] = React.useState("");
  const [showAdd, setShowAdd] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({ name: "", phone: "", city: "", status: "new" as string });
  const [formError, setFormError] = React.useState("");

  const showToast = React.useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? null : t)), 3500);
  }, []);

  React.useEffect(() => {
    if (!activeCall) return;
    const t = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [activeCall]);

  const filtered = leads.filter((l) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q || l.name.toLowerCase().includes(q) || l.phone.replace(/\s/g, "").includes(q.replace(/\s/g, "")) || l.city.toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || l.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const pendingFollowUps = leads.filter(
    (l) => l.status !== "closed-won" && l.status !== "closed-lost" && (l.status === "new" || l.disposition === "callback"),
  ).length;
  const closedWon = leads.filter((l) => l.status === "closed-won").length;
  const conversion = leads.length ? Math.round((closedWon / leads.length) * 100) : 0;

  function startCall(id: string, name: string, phone: string) {
    setActiveCall({ id, name, phone });
    setCallSeconds(0);
    showToast(`Calling ${name} · ${phone}`);
  }

  function endCall(disposition?: string) {
    if (!activeCall) return;
    const dur = `${String(Math.floor(callSeconds / 60)).padStart(2, "0")}:${String(callSeconds % 60).padStart(2, "0")}`;
    setCallsToday((c) => c + 1);
    setCallLog((log) => [`${activeCall.name} — ${disposition ?? "call ended"} · ${dur}`, ...log].slice(0, 5));

    if (disposition && activeCall.id.startsWith("L-")) {
      const statusMap: Record<string, string> = {
        Interested: "contacted",
        "Call Back": "contacted",
        "Site Visit": "site-visit",
        "Not Reachable": "not-reachable",
      };
      const dispMap: Record<string, string> = {
        Interested: "interested",
        "Call Back": "callback",
        "Site Visit": "site-visit-scheduled",
        "Not Reachable": "not-reachable",
      };
      setLeads((prev) =>
        prev.map((l) =>
          l.id === activeCall.id ? { ...l, status: statusMap[disposition] ?? l.status, disposition: dispMap[disposition] ?? l.disposition } : l,
        ),
      );
    }
    showToast(disposition ? `${activeCall.name} marked “${disposition}” · ${dur}` : `Call ended · ${dur}`);
    setActiveCall(null);
    setCallSeconds(0);
  }

  function placeManualCall() {
    const number = dialNumber.trim();
    if (number.replace(/\D/g, "").length < 10) {
      showToast("Enter a valid 10-digit number to place a call.");
      return;
    }
    const match = leads.find((l) => l.phone.replace(/\D/g, "").endsWith(number.replace(/\D/g, "").slice(-10)));
    startCall(match?.id ?? "manual", match?.name ?? "Manual dial", number);
  }

  function addLead(e: React.FormEvent) {
    e.preventDefault();
    if (form.name.trim().length < 2) return setFormError("Please enter the lead's name.");
    if (form.phone.replace(/\D/g, "").length < 10) return setFormError("Please enter a valid phone number (10+ digits).");
    const id = `L-${1007 + leads.length}`;
    const newLead: DemoLead = {
      id,
      name: form.name.trim(),
      phone: form.phone.trim(),
      status: form.status,
      disposition: null,
      city: form.city.trim() || "Delhi",
    };
    setLeads((prev) => [newLead, ...prev]);
    setShowAdd(false);
    setForm({ name: "", phone: "", city: "", status: "new" });
    setFormError("");
    setStatusFilter("all");
    setSearch("");
    showToast(`${newLead.name} added — Total Leads is now ${leads.length + 1}.`);
  }

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

  const inputCls =
    "w-full min-w-0 rounded-lg border border-input bg-background px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent dark:focus:ring-sky-400";

  return (
    <div className="flex flex-1 w-full min-w-0 max-w-full flex-col bg-background">
      <main className="w-full max-w-full min-w-0 flex-1 px-3 py-8 sm:px-6 sm:py-10 lg:px-12 xl:px-16">
        <BackButton className="mb-8" />
        <div className="w-full min-w-0 max-w-full">
          <div className="mb-8 flex min-w-0 flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="break-words text-2xl font-extrabold tracking-wide text-foreground sm:text-3xl">Live CRM Demo</h1>
              <p className="text-muted-foreground mt-1">Try the 1-tap dialer and follow-up engine — everything here works.</p>
            </div>
            <div className="flex w-full min-w-0 flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
              <div className="relative w-full min-w-0 sm:w-64">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, phone, city…"
                  aria-label="Search leads"
                  className={`${inputCls} pl-9 pr-9 transition-all focus:shadow-[0_0_0_4px_rgba(56,189,248,0.25)] dark:focus:shadow-[0_0_0_4px_rgba(56,189,248,0.35)]`}
                />
                {search && (
                  <button
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-slate-200 hover:text-foreground dark:hover:bg-[#1E3A5F] transition-all animate-toast-in"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <Button size="sm" className="w-full shrink-0 py-2.5 font-extrabold tracking-wide sm:w-auto" onClick={() => { setShowAdd(true); setFormError(""); }}>
                <UserPlus className="mr-2 h-4 w-4" /> Add Lead
              </Button>
            </div>
          </div>

          <div className="mb-8 grid min-w-0 grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <KPIStat label="Total Leads" value={<CountUp value={leads.length} />} icon={Phone} />
            <KPIStat label="Calls Today" value={<CountUp value={callsToday} />} icon={Clock} />
            <KPIStat label="Pending Follow-Ups" value={<CountUp value={pendingFollowUps} />} icon={MessageCircle} />
            <KPIStat label="Conversion" value={<CountUp value={conversion} suffix="%" />} icon={TrendingUp} />
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-3">
            <div className="w-full max-w-full min-w-0 space-y-3 lg:col-span-2">
              <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md p-3 shadow-sm sm:p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Filter className="h-4 w-4 text-accent dark:text-sky-300" />
                  <span className="min-w-0 break-words text-xs font-extrabold uppercase tracking-[0.18em] text-foreground">AI Smart Filter · by status</span>
                  <span className="ml-auto text-xs font-bold text-muted-foreground tabular-nums">
                    {filtered.length} of {leads.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pb-1">
                  {FILTERS.map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatusFilter(s)}
                      aria-pressed={statusFilter === s}
                      className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-extrabold tracking-wide border-2 transition-colors ${
                        statusFilter === s
                          ? "border-[#0F2C59] bg-[#0F2C59] text-white dark:border-sky-400 dark:bg-sky-400 dark:text-[#0B192C]"
                          : "border-slate-300 dark:border-[#2B4C73] text-muted-foreground hover:border-[#0D9488] hover:text-foreground dark:hover:border-sky-300"
                      }`}
                    >
                      {statusLabels[s]}
                    </button>
                  ))}
                </div>
              </div>

              <AnimateLeads>
                {filtered.map((lead) => (
                  <LeadCard
                    key={lead.id}
                    lead={lead}
                    onCall={() => startCall(lead.id, lead.name, lead.phone)}
                    waLink={waLink(lead.phone)}
                  />
                ))}
              </AnimateLeads>
              {filtered.length === 0 && (
                <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-[#2B4C73] bg-muted/30 p-6 text-center sm:p-10">
                  <p className="text-sm font-bold text-foreground">No leads match this filter.</p>
                  <p className="mt-1 text-sm text-muted-foreground">Try another status — or add a lead to get started.</p>
                  <Button size="sm" className="mt-4 font-bold" onClick={() => { setShowAdd(true); }}>
                    <UserPlus className="mr-2 h-4 w-4" /> Add Lead
                  </Button>
                </div>
              )}
            </div>

            <div className="w-full max-w-full min-w-0 space-y-6 self-start lg:sticky lg:top-24 lg:col-span-1">
              <DialerPanel
                activeCall={activeCall}
                seconds={callSeconds}
                onEnd={endCall}
                callLog={callLog}
                formatTime={formatTime}
                dialNumber={dialNumber}
                setDialNumber={setDialNumber}
                onPlaceCall={placeManualCall}
              />
            </div>
          </div>
        </div>
      </main>

      {showAdd && (
        <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4" onClick={() => setShowAdd(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-lead-title"
            className="w-full min-w-0 max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-[#2B4C73] bg-white dark:bg-[#0F243E] text-slate-900 dark:text-slate-100 p-4 shadow-2xl animate-toast-in max-h-[92vh] overflow-y-auto sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="add-lead-title" className="text-lg font-extrabold tracking-wide text-foreground flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-accent dark:text-sky-300" /> Add a Lead
              </h2>
              <button onClick={() => setShowAdd(false)} aria-label="Close" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 dark:border-[#2B4C73] text-muted-foreground hover:text-foreground transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
            {formError && (
              <p role="alert" className="mb-4 rounded-lg border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-700 dark:text-red-300">
                {formError}
              </p>
            )}
            <form onSubmit={addLead} className="space-y-4">
              <div>
                <label htmlFor="lead-name" className="mb-1.5 block text-sm font-bold text-foreground">Full name *</label>
                <input id="lead-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Ramesh Patel" className={inputCls} autoFocus />
              </div>
              <div>
                <label htmlFor="lead-phone" className="mb-1.5 block text-sm font-bold text-foreground">Phone number *</label>
                <input id="lead-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="e.g. +91 98765 43210 or +1 415 555 2671" inputMode="tel" className={inputCls} />
              </div>
              <div className="grid min-w-0 grid-cols-2 gap-3">
                <div>
                  <label htmlFor="lead-city" className="mb-1.5 block text-sm font-bold text-foreground">City</label>
                  <input id="lead-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Delhi" className={inputCls} />
                </div>
                <div>
                  <label htmlFor="lead-status" className="mb-1.5 block text-sm font-bold text-foreground">Status</label>
                  <select id="lead-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                    {ADDABLE_STATUSES.map((s) => (
                      <option key={s} value={s}>{statusLabels[s]}</option>
                    ))}
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              {form.status === "other" && (
                <div>
                  <label htmlFor="lead-custom-status" className="mb-1.5 block text-sm font-bold text-foreground">Custom status</label>
                  <input id="lead-custom-status" placeholder="Enter custom status..." className={inputCls} />
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="button" variant="outline" className="min-w-0 flex-1 font-bold" onClick={() => setShowAdd(false)}>Cancel</Button>
                <Button type="submit" className="min-w-0 flex-1 font-extrabold tracking-wide">Add Lead</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-[80] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 sm:left-auto sm:right-5 sm:translate-x-0">
          <div className="flex items-center gap-2.5 rounded-2xl border border-teal-300 dark:border-sky-400/40 bg-[#0F2C59] dark:bg-[#102A43] px-4 py-3.5 text-sm font-bold text-white shadow-2xl animate-toast-in">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
            <span className="min-w-0 break-words">{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function AnimateLeads({ children }: { children: React.ReactNode }) {
  return <div className="space-y-3">{children}</div>;
}

function KPIStat({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon: React.ComponentType<React.SVGProps<SVGSVGElement>> }) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md p-3 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 break-words text-[11px] font-extrabold uppercase leading-tight tracking-wider text-muted-foreground [overflow-wrap:anywhere] sm:text-xs">{label}</p>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-600/10 dark:bg-sky-400/15 text-teal-700 dark:text-sky-300 animate-coin-spin [animation-duration:7s]">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 break-words text-2xl font-black tracking-wide text-foreground sm:text-3xl">{value}</p>
    </div>
  );
}

function LeadCard({ lead, onCall, waLink }: { lead: DemoLead; onCall: () => void; waLink: string }) {
  return (
    <article className="group flex w-full max-w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md p-3 shadow-sm hover:border-[#0D9488]/70 dark:hover:border-sky-400/70 hover:shadow-md transition-all sm:p-3.5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0F2C59] to-[#0D9488] dark:from-sky-500 dark:to-teal-500 text-white text-xs font-extrabold">
          {lead.name.split(" ").map((n) => n[0]).join("")}
        </span>
        <span className="min-w-0">
          <span title={lead.name} className="block truncate text-sm font-extrabold tracking-wide text-foreground">{lead.name}</span>
          <span title={`${lead.phone} · ${lead.city} · ${lead.id}`} className="block truncate text-xs text-muted-foreground">
            {lead.phone} · {lead.city} · {lead.id}
          </span>
        </span>
      </div>
      <div className="flex w-full min-w-0 flex-wrap items-center gap-1.5 min-[480px]:w-auto sm:gap-2">
        <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-extrabold tracking-wide ${statusColors[lead.status] ?? statusColors.new}`}>
          {statusLabels[lead.status] ?? lead.status}
        </span>
        <button
          onClick={onCall}
          aria-label={`Place call to ${lead.name}`}
          title={`Place call · ${lead.phone}`}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#0D9488] to-[#0F766E] px-3 text-xs font-extrabold text-white shadow hover:scale-[1.03] active:scale-95 transition-transform"
        >
          <Phone className="h-4 w-4 shrink-0" />
          <span>Place Call</span>
        </button>
        <a href={waLink} target="_blank" rel="noopener noreferrer" title="WhatsApp" aria-label={`WhatsApp ${lead.name}`} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 dark:border-[#2B4C73] text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-300 hover:border-emerald-400 transition-colors">
          <MessageCircle className="h-4 w-4" />
        </a>
      </div>
    </article>
  );
}

function DialerPanel({
  activeCall,
  seconds,
  onEnd,
  callLog,
  formatTime,
  dialNumber,
  setDialNumber,
  onPlaceCall,
}: {
  activeCall: { id: string; name: string; phone: string } | null;
  seconds: number;
  onEnd: (disposition?: string) => void;
  callLog: string[];
  formatTime: (s: number) => string;
  dialNumber: string;
  setDialNumber: (v: string) => void;
  onPlaceCall: () => void;
}) {
  if (activeCall) {
    return (
      <div className="relative overflow-hidden rounded-3xl border-2 border-[#0D9488] dark:border-sky-400 bg-card p-4 shadow-2xl animate-page-flip sm:p-6" style={{ transformOrigin: "top center" }}>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-teal-500/10 to-transparent dark:from-sky-400/10" />
        <div className="relative">
          <h2 className="text-lg font-extrabold tracking-wide text-foreground flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
            </span>
            Call in Progress
          </h2>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground font-semibold">Contact</span>
              <span className="min-w-0 break-words text-right font-extrabold text-foreground">{activeCall.name}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground font-semibold">Number</span>
              <span className="min-w-0 break-all text-right font-mono font-bold text-foreground">{activeCall.phone}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground font-semibold">Duration</span>
              <span className="shrink-0 text-3xl font-mono font-black tabular-nums text-primary dark:text-sky-300">{formatTime(seconds)}</span>
            </div>
          </div>

          <p className="mt-6 mb-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Tag the outcome</p>
          <div className="grid min-w-0 grid-cols-2 gap-2">
            {["Interested", "Site Visit", "Call Back", "Not Reachable"].map((d) => (
              <Button key={d} size="sm" variant="outline" onClick={() => onEnd(d)} className="w-full min-w-0 break-words font-bold">
                {d}
              </Button>
            ))}
          </div>

          <a href={`https://wa.me/${activeCall.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#0D9488] py-2.5 text-sm font-extrabold text-white hover:bg-[#0F766E] transition-colors">
            <MessageCircle className="h-4 w-4" /> WhatsApp Follow-Up
          </a>

          {callLog.length > 0 && (
            <div className="mt-5 border-t border-border pt-4">
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Recent calls</p>
              <div className="space-y-1.5">
                {callLog.map((entry, i) => (
                  <p key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <PhoneCall className="h-3.5 w-3.5 shrink-0 text-accent dark:text-sky-300" /> <span className="min-w-0 truncate">{entry}</span>
                  </p>
                ))}
              </div>
            </div>
          )}

          <Button variant="destructive" onClick={() => onEnd()} className="mt-5 w-full font-extrabold tracking-wide">
            End Call
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md p-4 shadow-lg sm:p-6 lg:sticky lg:top-24">
      <h2 className="text-lg font-extrabold tracking-wide text-foreground mb-1">Quick Dialer</h2>
      <p className="text-xs text-muted-foreground mb-4">Type any number — or tap Place Call on a lead.</p>
      <div className="space-y-3">
        <label className="relative block">
          <span className="sr-only">Phone number to dial</span>
          <Phone className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
          <input
            value={dialNumber}
            onChange={(e) => setDialNumber(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onPlaceCall()}
            placeholder="e.g. +91 98765 43210 or +1 415 555 2671"
            inputMode="tel"
            className="w-full min-w-0 rounded-xl border border-input bg-background py-3 pl-9 pr-3 text-base sm:text-lg font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent dark:focus:ring-sky-400"
          />
        </label>
        <Button className="w-full min-w-0 py-3 font-extrabold tracking-wide" onClick={onPlaceCall}>
          <PhoneCall className="mr-2 h-4 w-4" /> Place Call
        </Button>
      </div>
      {callLog.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Recent calls</p>
          <div className="space-y-1.5">
            {callLog.map((entry, i) => (
              <p key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <PhoneCall className="h-3.5 w-3.5 shrink-0 text-accent dark:text-sky-300" /> <span className="min-w-0 truncate">{entry}</span>
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
