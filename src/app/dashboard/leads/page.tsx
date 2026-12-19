"use client";

import React from "react";
import { Search, Phone, X, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LEADS } from "@/data/seed";
import { cn } from "@/lib/utils";
import { useDashboardSearch } from "@/components/layout/dashboard-layout";

const statusLabels: Record<string, string> = {
  new: "New Lead",
  contacted: "Contacted",
  "site-visit": "Site Visit",
  negotiation: "Negotiation",
  "closed-won": "Closed Won",
  "closed-lost": "Closed Lost",
};
const statusColors: Record<string, string> = {
  new: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  contacted: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  "site-visit": "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  negotiation: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  "closed-won": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  "closed-lost": "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

export default function LeadsDialer() {
  const { searchQuery } = useDashboardSearch();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [dialerOpen, setDialerOpen] = React.useState(false);
  const [addLeadOpen, setAddLeadOpen] = React.useState(false);
  const [activeCall, setActiveCall] = React.useState<{ id: string; name: string; phone: string } | null>(null);
  const [callSeconds, setCallSeconds] = React.useState(0);
  const [callLog, setCallLog] = React.useState<string[]>([]);

  const combinedSearch = (search || searchQuery).trim().toLowerCase();
  const filtered = LEADS.filter((l) => {
    const matchSearch =
      !combinedSearch ||
      l.name.toLowerCase().includes(combinedSearch) ||
      l.phone.includes(combinedSearch) ||
      l.city.toLowerCase().includes(combinedSearch);
    const matchStatus = statusFilter === "all" || l.status === statusFilter;
    return matchSearch && matchStatus;
  });

  React.useEffect(() => {
    let t: NodeJS.Timeout;
    if (activeCall) {
      t = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    }
    return () => clearInterval(t);
  }, [activeCall]);

  const startCall = (lead: typeof LEADS[number]) => {
    setActiveCall({ id: lead.id, name: lead.name, phone: lead.phone });
    setCallSeconds(0);
    setCallLog([]);
  };

  const endCall = (disposition: string) => {
    setCallLog([...callLog, `${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} — ${disposition}`]);
    setActiveCall(null);
    setCallSeconds(0);
  };

  const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">1-Tap Dialer & Leads</h1>
          <p className="text-muted-foreground">Manage leads and place calls with one tap.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => setAddLeadOpen(true)}>Add Lead</Button>
          <Button variant="outline" onClick={() => setDialerOpen(true)}>
            <Phone className="mr-2 h-4 w-4" /> Quick Dial
          </Button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-1/3 space-y-4">
          <LeadSearchBar search={search} onSearch={setSearch} statusFilter={statusFilter} onStatusFilter={setStatusFilter} />
          <div className="space-y-2">
            {filtered.map((lead) => (
              <LeadRow key={lead.id} lead={lead} onCall={() => startCall(lead)} waLink={waLink(lead.phone)} />
            ))}
            {filtered.length === 0 && (
              <div className="p-4 rounded-xl border border-dashed border-border/50 text-center text-sm text-muted-foreground">
                No leads found
              </div>
            )}
          </div>
        </div>

        <div className="lg:flex-1">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-bold text-foreground mb-4">Lead Details</h2>
            <p className="text-muted-foreground text-sm">Select a lead from the list to view details and call.</p>
          </div>
        </div>
      </div>

      {/* Dialer Drawer */}
      {dialerOpen && (
        <DialerDrawer onClose={() => setDialerOpen(false)} />
      )}

      {/* Active Call Drawer */}
      {activeCall && (
        <ActiveCallDrawer
          call={activeCall}
          seconds={callSeconds}
          onEnd={endCall}
          log={callLog}
          waLink={waLink(activeCall.phone)}
        />
      )}

      {/* Add Lead Modal */}
      {addLeadOpen && (
        <AddLeadModal onClose={() => setAddLeadOpen(false)} />
      )}
    </div>
  );
}

function LeadSearchBar({ search, onSearch, statusFilter, onStatusFilter }: { search: string; onSearch: (v: string) => void; statusFilter: string; onStatusFilter: (v: string) => void }) {
  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <div className="flex items-center gap-2 mb-3">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search by name, phone or city"
          className="flex-1 bg-transparent border-none outline-none text-sm text-foreground"
        />
      </div>
      <div className="flex gap-2">
        {["all", "new", "contacted", "site-visit", "negotiation", "closed-won"].map((s) => (
          <button
            key={s}
            onClick={() => onStatusFilter(s)}
            className={cn(
              "px-3 py-1.5 rounded-md text-xs font-medium border transition-colors",
              statusFilter === s
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border/50 text-muted-foreground hover:bg-accent/50",
            )}
          >
            {statusLabels[s] || s}
          </button>
        ))}
      </div>
    </div>
  );
}

function LeadRow({ lead, onCall, waLink }: { lead: typeof LEADS[number]; onCall: () => void; waLink: string }) {
  return (
    <div className="group flex items-center justify-between gap-3 p-3 rounded-xl border border-border/50 bg-background hover:border-accent/50 transition-colors cursor-pointer">
      <div className="flex items-center gap-3 overflow-hidden">
        <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
          {lead.name.split(" ").map((n) => n[0]).join("")}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{lead.name}</p>
          <p className="text-xs text-muted-foreground truncate">{lead.phone}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${statusColors[lead.status]}`}>
          {statusLabels[lead.status]}
        </span>
        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); onCall(); }} className="h-8 w-8 p-0">
          <Phone className="h-4 w-4" />
        </Button>
        <a href={waLink} target="_blank" rel="noopener noreferrer" className="p-1.5 text-muted-foreground hover:text-accent transition-colors" title="WhatsApp">
          <MessageCircle className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}

function DialerDrawer({ onClose }: { onClose: () => void }) {
  const [number, setNumber] = React.useState("");

  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="bg-card w-full max-w-md p-6 rounded-t-2xl shadow-2xl border-t border-border animate-in slide-in-from-bottom duration-300">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-foreground">Quick Dial</h2>
          <button onClick={onClose} className="p-2 text-muted-foreground hover:bg-accent rounded-lg"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-3">
          <input
            value={number}
            onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))}
            placeholder="+91 XXXXX XXXXX"
            className="w-full px-4 py-3 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-accent text-lg font-mono"
            maxLength={13}
          />
          <div className="grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((key) => (
              <button
                key={key}
                onClick={() => setNumber(number + key)}
                className="h-12 rounded-xl border border-border/50 bg-background flex items-center justify-center text-sm font-medium"
              >
                {key}
              </button>
            ))}
          </div>
          <div className="mt-4 flex justify-end">
            <Button disabled className="w-full">Call</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ActiveCallDrawer({ call, seconds, onEnd, log, waLink }: { call: { id: string; name: string; phone: string }; seconds: number; onEnd: (d: string) => void; log: string[]; waLink: string }) {
  const formatTime = (s: number) => {
    const m = Math.floor(s / 60).toString().padStart(2, "0");
    const sec = (s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => onEnd("missed")} />
      <div className="bg-card w-full max-w-md p-6 rounded-t-2xl shadow-2xl border-t border-border animate-in slide-in-from-bottom duration-300">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-foreground">Call in Progress</h2>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Contact</span>
            <span className="font-medium text-foreground">{call.name}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Number</span>
            <span className="text-sm font-mono text-foreground">{call.phone}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Duration</span>
            <span className="text-xl font-mono font-bold text-primary">{formatTime(seconds)}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Button size="sm" variant="outline" onClick={() => onEnd("interested")} className="w-full">Interested</Button>
            <Button size="sm" variant="outline" onClick={() => onEnd("callback")} className="w-full">Call Back</Button>
            <Button size="sm" variant="outline" onClick={() => onEnd("not-reachable")} className="w-full">Not Reachable</Button>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <a href={waLink} target="_blank" rel="noopener noreferrer" className="flex-1 bg-accent text-accent-foreground text-center py-2 rounded-lg text-sm font-bold hover:bg-accent/90 transition-colors">
              WhatsApp Follow-Up
            </a>
            <button onClick={() => onEnd("callback")} className="p-2 text-muted-foreground hover:bg-accent rounded-lg">Log Note</button>
          </div>
          <div className="mt-2 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase">Call Log</p>
            {log.map((entry, i) => (
              <div key={i} className="text-xs text-muted-foreground truncate">{entry}</div>
            ))}
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <Button variant="destructive" onClick={() => onEnd("ended")} className="w-full">End Call</Button>
        </div>
      </div>
    </div>
  );
}

function AddLeadModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [city, setCity] = React.useState("");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="bg-card p-6 rounded-2xl shadow-2xl border border-border w-full max-w-md animate-in fade-in zoom-in duration-300">
        <h2 className="text-lg font-bold text-foreground mb-4">Add New Lead</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent" placeholder="e.g. Rajesh Verma" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent" placeholder="+91 XXXXX XXXXX" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">City</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent" placeholder="e.g. Delhi" />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled>Save Lead</Button>
        </div>
      </div>
    </div>
  );
}
