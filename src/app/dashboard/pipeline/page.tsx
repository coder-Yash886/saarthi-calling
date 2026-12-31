"use client";

import React from "react";
import { ChevronRight } from "lucide-react";
import type { LeadRecord } from "@/types/crm";

interface StageConfig {
  id: string;
  name: string;
  color: string;
}

const stages: StageConfig[] = [
  { id: "new", name: "New Lead", color: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  { id: "contacted", name: "Contacted", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  { id: "site-visit", name: "Demo / Site Visit", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  { id: "negotiation", name: "Negotiation", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
  { id: "closed-won", name: "Closed Won", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  { id: "closed-lost", name: "Closed Lost", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  { id: "not-reachable", name: "Not Reachable", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
];

export default function Pipeline() {
  const [leads, setLeads] = React.useState<LeadRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const [reloadToken, setReloadToken] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    fetch("/api/leads")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load pipeline.");
        return data;
      })
      .then((data) => {
        if (!active) return;
        setLeads(data.leads ?? []);
        setError("");
      })
      .catch(() => {
        if (active) setError("Unable to load pipeline.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadToken]);

  async function moveLead(leadId: string, status: string) {
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to move lead.");
        return;
      }
      setReloadToken((n) => n + 1);
    } catch {
      setError("Network error while moving lead.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Deals Pipeline</h1>
          <p className="text-muted-foreground">Kanban view of leads across deal stages.</p>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {loading && <p className="text-sm text-muted-foreground">Loading pipeline...</p>}

      <div className="flex flex-col gap-4 md:flex-row md:flex-nowrap overflow-x-auto pb-4">
        {stages.map((stage) => {
          const stageLeads = leads.filter((lead) => (lead.status || "new") === stage.id);
          return (
            <KanbanColumn
              key={stage.id}
              stage={stage}
              leads={stageLeads}
              onMove={moveLead}
            />
          );
        })}
      </div>

      <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="text-sm text-muted-foreground">
          {leads.length} total leads across {stages.length} stages
        </div>
        <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
          {stages.map((s) => (
            <span key={s.id} className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium border ${s.color}`}>
              <span className="w-2 h-2 rounded-full bg-current opacity-60" />
              {s.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function KanbanColumn({
  stage,
  leads,
  onMove,
}: {
  stage: StageConfig;
  leads: LeadRecord[];
  onMove: (leadId: string, status: string) => void | Promise<void>;
}) {
  return (
    <div className="flex-none w-72 flex flex-col gap-2">
      <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-border/50 mb-1">
        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${stage.color}`}>
            {stage.name}
          </span>
          <span className="text-xs font-medium text-muted-foreground">{leads.length}</span>
        </div>
      </div>
      <div className="flex-1 min-h-[300px] bg-muted/30 rounded-xl p-2 space-y-2 overflow-y-auto" role="listbox" aria-label={stage.name}>
        {leads.map((lead) => (
          <LeadCard key={lead.id} lead={lead} onMove={onMove} />
        ))}
        {leads.length === 0 && (
          <div className="py-4 text-center text-xs text-muted-foreground">Empty</div>
        )}
      </div>
    </div>
  );
}

function LeadCard({ lead, onMove }: { lead: LeadRecord; onMove: (leadId: string, status: string) => void | Promise<void> }) {
  return (
    <div className="p-3 rounded-lg border border-border bg-card shadow-sm hover:shadow-md transition-shadow group">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold text-muted-foreground uppercase">{lead.code}</span>
        <ChevronRight className="h-3 w-3 text-muted-foreground group-hover:text-accent" />
      </div>
      <p className="text-sm font-medium text-foreground mb-1">{lead.name}</p>
      <p className="text-xs text-muted-foreground mb-3">{lead.phone}</p>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-accent">₹{((lead.value || 0) / 100000).toFixed(1)}L</span>
        <span className="text-xs text-muted-foreground">{lead.city || "—"}</span>
      </div>
      <select
        value={lead.status || "new"}
        onChange={(e) => {
          void onMove(lead.id, e.target.value);
        }}
        aria-label={`Move ${lead.name} to stage`}
        className="w-full rounded-md border border-input bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
      >
        {stages.map((stage) => (
          <option key={stage.id} value={stage.id}>{stage.name}</option>
        ))}
      </select>
    </div>
  );
}
