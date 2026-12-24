"use client";

import React from "react";
import { Search, Phone, X, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDashboardSearch } from "@/components/layout/dashboard-layout";
import type { LeadRecord } from "@/types/crm";

const statusLabels: Record<string, string> = {
  new: "New Lead",
  contacted: "Contacted",
  "site-visit": "Site Visit",
  negotiation: "Negotiation",
  "closed-won": "Closed Won",
  "closed-lost": "Closed Lost",
  "not-reachable": "Not Reachable",
};
const statusColors: Record<string, string> = {
  new: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  contacted: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  "site-visit": "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  negotiation: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  "closed-won": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  "closed-lost": "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  "not-reachable": "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
};

export default function LeadsDialer() {
  const { searchQuery } = useDashboardSearch();
  const [leads, setLeads] = React.useState<LeadRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [toast, setToast] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [dialerOpen, setDialerOpen] = React.useState(false);
  const [addLeadOpen, setAddLeadOpen] = React.useState(false);
  const [selectedLeadId, setSelectedLeadId] = React.useState<string | null>(null);
  const [activeCall, setActiveCall] = React.useState<{ id: string; name: string; phone: string } | null>(null);
  const [callSeconds, setCallSeconds] = React.useState(0);
  const [callLog, setCallLog] = React.useState<string[]>([]);

  const [reloadToken, setReloadToken] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    fetch("/api/leads")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load leads.");
        return data;
      })
      .then((data) => {
        if (!active) return;
        setLeads(data.leads ?? []);
        setError("");
      })
      .catch(() => {
        if (active) setError("Unable to load leads.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const combinedSearch = (search || searchQuery).trim().toLowerCase();
  const filtered = leads.filter((l) => {
    const matchSearch =
      !combinedSearch ||
      l.name.toLowerCase().includes(combinedSearch) ||
      l.phone.toLowerCase().includes(combinedSearch) ||
      l.city.toLowerCase().includes(combinedSearch) ||
      (l.email ?? "").toLowerCase().includes(combinedSearch);
    const matchStatus = statusFilter === "all" || l.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const selectedLead = leads.find((lead) => lead.id === selectedLeadId) ?? null;

  React.useEffect(() => {
    let t: NodeJS.Timeout | undefined;
    if (activeCall) {
      t = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    }
    return () => {
      if (t) clearInterval(t);
    };
  }, [activeCall]);

  const startCall = (lead: LeadRecord) => {
    setActiveCall({ id: lead.id, name: lead.name, phone: lead.phone });
    setCallSeconds(0);
    setCallLog([]);
    dialNumber(lead.phone);
  };

  const endCall = (disposition: string) => {
    const call = activeCall;
    const seconds = callSeconds;
    setCallLog([...callLog, `${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} — ${disposition}`]);
    setActiveCall(null);
    setCallSeconds(0);
    if (!call) return;
    void (async () => {
      try {
        const res = await fetch("/api/calls", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            leadId: call.id,
            disposition,
            durationSeconds: seconds,
            notes: "",
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Failed to log call.");
          return;
        }
        setToast(`Call with ${call.name} logged (${disposition}).`);
        setTimeout(() => setToast(""), 3000);
        setReloadToken((n) => n + 1);
      } catch {
        setError("Network error while logging call.");
      }
    })();
  };

  const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">1-Tap Dialer &amp; Leads</h1>
          <p className="text-muted-foreground">Manage leads and place calls with one tap.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => setAddLeadOpen(true)}>Add Lead</Button>
          <Button variant="outline" onClick={() => setDialerOpen(true)}>
            <Phone className="mr-2 h-4 w-4" /> Quick Dial
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {toast && (
        <div role="status" className="rounded-xl border border-emerald-300 dark:border-emerald-400/40 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
          {toast}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-1/3 space-y-4">
          <LeadSearchBar search={search} onSearch={setSearch} statusFilter={statusFilter} onStatusFilter={setStatusFilter} />
          <div className="space-y-2">
            {loading && (
              <div className="p-4 rounded-xl border border-dashed border-border/50 text-center text-sm text-muted-foreground">
                Loading leads...
              </div>
            )}
            {!loading && filtered.map((lead) => (
              <LeadRow
                key={lead.id}
                lead={lead}
                active={selectedLeadId === lead.id}
                onSelect={() => setSelectedLeadId(lead.id)}
                onCall={() => startCall(lead)}
                waLink={waLink(lead.phone)}
              />
            ))}
            {!loading && filtered.length === 0 && (
              <div className="p-4 rounded-xl border border-dashed border-border/50 text-center text-sm text-muted-foreground">
                No leads found
              </div>
            )}
          </div>
        </div>

        <div className="lg:flex-1">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-bold text-foreground mb-4">Lead Details</h2>
            {selectedLead ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{selectedLead.code}</p>
                    <p className="text-xl font-bold text-foreground">{selectedLead.name}</p>
                    <p className="text-sm text-muted-foreground">{selectedLead.phone} · {selectedLead.city || "—"}</p>
                  </div>
                  <span className={`px-2 py-1 rounded text-[10px] font-bold ${statusColors[selectedLead.status] || statusColors.new}`}>
                    {statusLabels[selectedLead.status] || selectedLead.status}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 text-sm">
                  <DetailRow label="Email" value={selectedLead.email || "—"} />
                  <DetailRow label="Source" value={selectedLead.source || "—"} />
                  <DetailRow label="Assigned To" value={selectedLead.assignedTo || "—"} />
                  <DetailRow label="Value" value={`₹${(selectedLead.value || 0).toLocaleString("en-IN")}`} />
                  <DetailRow label="Last Contact" value={selectedLead.lastContact || "Never"} />
                  <DetailRow label="Next Follow-Up" value={selectedLead.nextFollowUp || "N/A"} />
                </div>
                {selectedLead.notes && (
                  <p className="rounded-xl border border-border/60 bg-muted/30 p-3 text-sm text-muted-foreground">
                    {selectedLead.notes}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => startCall(selectedLead)}>
                    <Phone className="mr-2 h-4 w-4" /> Call
                  </Button>
                  <a href={waLink(selectedLead.phone)} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline">
                      <MessageCircle className="mr-2 h-4 w-4" /> WhatsApp
                    </Button>
                  </a>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">Select a lead from the list to view details and call.</p>
            )}
          </div>
        </div>
      </div>

      {dialerOpen && (
        <DialerDrawer onClose={() => setDialerOpen(false)} />
      )}

      {activeCall && (
        <ActiveCallDrawer
          call={activeCall}
          seconds={callSeconds}
          onEnd={endCall}
          log={callLog}
          waLink={waLink(activeCall.phone)}
        />
      )}

      {addLeadOpen && (
        <AddLeadModal
          onClose={() => setAddLeadOpen(false)}
          onCreated={(lead) => {
            setAddLeadOpen(false);
            setToast(`Added lead "${lead.name}" (${lead.city || "India"})`);
            setTimeout(() => setToast(""), 3500);
            setReloadToken((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-foreground break-words">{value}</p>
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
      <div className="flex flex-wrap gap-2">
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

function LeadRow({
  lead,
  active,
  onSelect,
  onCall,
  waLink,
}: {
  lead: LeadRecord;
  active: boolean;
  onSelect: () => void;
  onCall: () => void;
  waLink: string;
}) {
  const initials = lead.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
  return (
    <div
      onClick={onSelect}
      className={cn(
        "group flex items-center justify-between gap-3 p-3 rounded-xl border bg-background transition-colors cursor-pointer",
        active ? "border-accent ring-1 ring-accent/40" : "border-border/50 hover:border-accent/50",
      )}
    >
      <div className="flex items-center gap-3 overflow-hidden">
        <div className="h-9 w-9 shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
          {initials || "LD"}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{lead.name}</p>
          <p className="text-xs text-muted-foreground truncate">{lead.phone}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${statusColors[lead.status] || statusColors.new}`}>
          {statusLabels[lead.status] || lead.status}
        </span>
        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); onCall(); }} className="h-8 w-8 p-0" aria-label={`Call ${lead.name}`}>
          <Phone className="h-4 w-4" />
        </Button>
        <a href={waLink} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="p-1.5 text-muted-foreground hover:text-accent transition-colors" title="WhatsApp">
          <MessageCircle className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}

function dialNumber(phone: string) {
  if (typeof window === "undefined") return;
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.replace(/\D/g, "").length < 3) return;
  window.location.href = `tel:${digits}`;
}

function DialerDrawer({ onClose }: { onClose: () => void }) {
  const [number, setNumber] = React.useState("");
  const digits = number.replace(/\D/g, "");

  function placeCall() {
    if (digits.length < 10) return;
    dialNumber(digits);
  }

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
            onChange={(e) => setNumber(e.target.value.replace(/[^\d+]/g, ""))}
            placeholder="+91 XXXXX XXXXX"
            className="w-full px-4 py-3 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-accent text-lg font-mono"
            maxLength={15}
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
            <Button disabled={digits.length < 10} onClick={placeCall} className="w-full">Call</Button>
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

function AddLeadModal({ onClose, onCreated }: { onClose: () => void; onCreated: (lead: LeadRecord) => void | Promise<void> }) {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [city, setCity] = React.useState("");
  const [status, setStatus] = React.useState("new");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError("Name and phone number are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          city: city.trim() || "India",
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save lead.");
        return;
      }
      await onCreated(data.lead as LeadRecord);
    } catch {
      setError("Network error while saving lead.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="bg-card p-6 rounded-2xl shadow-2xl border border-border w-full max-w-md animate-in fade-in zoom-in duration-300">
        <h2 className="text-lg font-bold text-foreground mb-4">Add New Lead</h2>
        {error && (
          <p role="alert" className="mb-4 rounded-lg border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Full Name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent" placeholder="e.g. Rajesh Verma" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Phone *</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent" placeholder="+91 XXXXX XXXXX" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">City</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent" placeholder="e.g. Delhi" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent">
              <option value="new">New Lead</option>
              <option value="contacted">Contacted</option>
              <option value="site-visit">Site Visit</option>
              <option value="negotiation">Negotiation</option>
              <option value="closed-won">Closed Won</option>
            </select>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Lead"}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
