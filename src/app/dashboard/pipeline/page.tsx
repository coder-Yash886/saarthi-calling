"use client";

import React from "react";
import Link from "next/link";
import { RefreshCw, Phone, ShieldAlert, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Stage = "Hot" | "Warm" | "Cold" | "Converted";

interface LeadRow {
  id: number;
  name: string;
  phone: string;
  status: Stage;
  consent: number | boolean;
  followup: string | null;
  blocked: number | boolean;
}

const STAGES: { id: Stage; name: string; badge: string }[] = [
  { id: "Hot", name: "Hot", badge: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300" },
  { id: "Warm", name: "Warm", badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300" },
  { id: "Cold", name: "Cold", badge: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300" },
  { id: "Converted", name: "Converted", badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300" },
];

export default function Pipeline() {
  const [leads, setLeads] = React.useState<LeadRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [updatingId, setUpdatingId] = React.useState<number | null>(null);

  const load = React.useCallback(async () => {
    setError("");
    try {
      const res = await fetch("/api/calling/operations", { cache: "no-store" });
      if (res.status === 401) {
        setError("Please sign in to view the live pipeline.");
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to load pipeline leads.");
        return;
      }
      setLeads(Array.isArray(data.leads) ? data.leads : []);
    } catch {
      setError("Unable to connect to workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/calling/operations", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          setError("Please sign in to view the live pipeline.");
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Unable to load pipeline leads.");
          return;
        }
        setLeads(Array.isArray(data.leads) ? data.leads : []);
      })
      .catch(() => {
        if (active) setError("Unable to connect to workspace.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function moveStage(id: number, status: Stage) {
    setUpdatingId(id);
    setError("");
    try {
      const res = await fetch("/api/calling/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", id, status }),
      });
      if (res.status === 401) {
        location.replace("/login");
        return;
      }
      if (res.ok) {
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Unable to update lead stage.");
      }
    } catch {
      setError("Unable to connect to workspace.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Deals Pipeline</h1>
          <p className="text-muted-foreground">Live Kanban view of leads across calling stages.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => { setLoading(true); void load(); }} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Link href="/dashboard#leads">
            <Button>Open Workspace</Button>
          </Link>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 text-sm font-medium text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-4 md:flex-row md:flex-nowrap overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const stageLeads = leads.filter((l) => l.status === stage.id);
          return (
            <div key={stage.id} className="flex-none w-72 flex flex-col gap-2">
              <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-border/50 mb-1">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${stage.badge}`}>
                    {stage.name}
                  </span>
                  <span className="text-xs font-medium text-muted-foreground">{stageLeads.length}</span>
                </div>
              </div>
              <div className="flex-1 min-h-[300px] bg-muted/30 rounded-xl p-2 space-y-2 overflow-y-auto" role="listbox" aria-label={stage.name}>
                {stageLeads.map((lead) => (
                  <div key={lead.id} className="p-3 rounded-lg border border-border bg-card shadow-sm space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">#{lead.id}</span>
                      {lead.blocked ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                          <ShieldAlert className="h-3 w-3" /> DNC
                        </span>
                      ) : lead.consent ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" /> Consent
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm font-medium text-foreground">{lead.name}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {lead.phone}
                    </p>
                    <select
                      aria-label={`Stage for ${lead.name}`}
                      value={lead.status}
                      disabled={updatingId === lead.id}
                      onChange={(e) => void moveStage(lead.id, e.target.value as Stage)}
                      className="w-full text-xs rounded-md border border-input bg-background px-2 py-1 text-foreground"
                    >
                      {STAGES.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                ))}
                {!loading && stageLeads.length === 0 && (
                  <div className="py-4 text-center text-xs text-muted-foreground">Empty</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
        <span>{leads.length} total leads across {STAGES.length} stages</span>
      </div>
    </div>
  );
}
