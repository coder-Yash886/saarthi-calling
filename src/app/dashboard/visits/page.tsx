"use client";

import React from "react";
import { Briefcase, Clock, Copy, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FollowUpRecord, LeadRecord } from "@/types/crm";

export default function VisitsPage() {
  const [followUps, setFollowUps] = React.useState<FollowUpRecord[]>([]);
  const [leads, setLeads] = React.useState<LeadRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [toast, setToast] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [reloadToken, setReloadToken] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/followups"), fetch("/api/leads")])
      .then(async ([followUpsRes, leadsRes]) => {
        const [followUpsData, leadsData] = await Promise.all([
          followUpsRes.json(),
          leadsRes.json(),
        ]);
        if (!followUpsRes.ok) {
          throw new Error(followUpsData.error || "Failed to load visits.");
        }
        if (!leadsRes.ok) {
          throw new Error(leadsData.error || "Failed to load leads.");
        }
        if (!active) return;
        setFollowUps(followUpsData.followUps ?? []);
        setLeads(leadsData.leads ?? []);
        setError("");
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load visits.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const visits = followUps.filter((fu) => fu.type === "visit");
  const activeVisits = visits.filter((fu) => fu.status !== "done");
  const completedVisits = visits.filter((fu) => fu.status === "done");
  const siteVisitLeads = leads.filter((lead) => lead.status === "site-visit");

  async function markDone(fu: FollowUpRecord) {
    try {
      const res = await fetch("/api/followups", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: fu.id, status: "done" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update visit.");
        return;
      }
      setToast(`Marked visit with ${fu.leadName} as done.`);
      setTimeout(() => setToast(""), 3000);
      setReloadToken((n) => n + 1);
    } catch {
      setError("Network error while updating visit.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Meetings / Visits</h1>
          <p className="text-muted-foreground">Schedule and track site visits for your leads.</p>
        </div>
        <Button className="shadow-lg shadow-accent/25" onClick={() => setModalOpen(true)}>
          <Briefcase className="mr-2 h-4 w-4" /> Schedule Visit
        </Button>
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

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading visits...</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h2 className="text-lg font-bold text-foreground mb-4">Upcoming &amp; Scheduled Visits</h2>
              <div className="space-y-3">
                {activeVisits.map((fu) => (
                  <div key={fu.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 p-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{fu.leadName}</p>
                      <p className="text-xs text-muted-foreground">{fu.phone}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" /> {fu.dueAt}
                      </p>
                      {fu.template && (
                        <p className="mt-1 text-sm text-muted-foreground">{fu.template}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded text-[10px] font-bold ${
                        fu.status === "overdue"
                          ? "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                          : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                      }`}>
                        {fu.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(fu.phone);
                          setToast(`Copied ${fu.phone}`);
                          setTimeout(() => setToast(""), 2000);
                        }}
                        className="rounded-lg border border-input p-2 text-muted-foreground hover:text-foreground"
                        aria-label={`Copy ${fu.leadName} phone`}
                        title="Copy number"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <Button size="sm" variant="outline" onClick={() => { void markDone(fu); }}>
                        Mark Done
                      </Button>
                    </div>
                  </div>
                ))}
                {activeVisits.length === 0 && (
                  <p className="text-sm text-muted-foreground">No visits scheduled yet.</p>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h2 className="text-lg font-bold text-foreground mb-4">Site Visit Leads</h2>
              <div className="space-y-3">
                {siteVisitLeads.map((lead) => (
                  <div key={lead.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 p-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{lead.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {lead.phone} · {lead.city || "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(lead.phone);
                          setToast(`Copied ${lead.phone}`);
                          setTimeout(() => setToast(""), 2000);
                        }}
                        className="rounded-lg border border-input p-2 text-muted-foreground hover:text-foreground"
                        aria-label={`Copy ${lead.name} phone`}
                        title="Copy number"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <Button size="sm" variant="outline" onClick={() => { setModalOpen(true); }}>
                        Schedule Follow-Up
                      </Button>
                    </div>
                  </div>
                ))}
                {siteVisitLeads.length === 0 && (
                  <p className="text-sm text-muted-foreground">No leads are currently in the Site Visit stage.</p>
                )}
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h2 className="text-lg font-bold text-foreground mb-4">Visit Summary</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border/50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Active</p>
                  <p className="text-2xl font-bold text-accent">{activeVisits.length}</p>
                </div>
                <div className="rounded-xl border border-border/50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{completedVisits.length}</p>
                </div>
                <div className="rounded-xl border border-border/50 p-3 col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Site Visit Stage Leads</p>
                  <p className="text-2xl font-bold text-primary">{siteVisitLeads.length}</p>
                </div>
              </div>
            </section>

            {completedVisits.length > 0 && (
              <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-bold text-foreground mb-4">Completed Visits</h2>
                <div className="space-y-2">
                  {completedVisits.slice(0, 5).map((fu) => (
                    <div key={fu.id} className="rounded-lg border border-border/50 p-3 text-sm">
                      <p className="font-medium text-foreground">{fu.leadName}</p>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" /> {fu.dueAt}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}

      {modalOpen && (
        <ScheduleVisitModal
          leads={leads}
          onClose={() => setModalOpen(false)}
          onCreated={(leadName) => {
            setModalOpen(false);
            setToast(`Visit scheduled with ${leadName}.`);
            setTimeout(() => setToast(""), 3000);
            setReloadToken((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}

function ScheduleVisitModal({
  leads,
  onClose,
  onCreated,
}: {
  leads: LeadRecord[];
  onClose: () => void;
  onCreated: (leadName: string) => void;
}) {
  const [leadId, setLeadId] = React.useState(leads[0]?.id ?? "");
  const [dueAt, setDueAt] = React.useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T11:00`;
  });
  const [notes, setNotes] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!leadId || !dueAt) {
      setError("Please select a lead and date/time.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/followups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId,
          type: "visit",
          dueAt,
          template: notes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to schedule visit.");
        return;
      }
      const selected = leads.find((lead) => lead.id === leadId);
      onCreated(selected?.name || "lead");
    } catch {
      setError("Network error while scheduling visit.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
        <h2 className="text-lg font-bold text-foreground mb-4">Schedule Site Visit</h2>
        {leads.length === 0 && (
          <p className="mb-4 text-sm text-muted-foreground">Add a lead first before scheduling a visit.</p>
        )}
        {error && (
          <p role="alert" className="mb-4 rounded-lg border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="visit-lead" className="block text-xs font-medium text-muted-foreground mb-1">Lead</label>
            <select
              id="visit-lead"
              value={leadId}
              onChange={(e) => setLeadId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent"
            >
              {leads.length === 0 && <option value="">No leads available</option>}
              {leads.map((lead) => (
                <option key={lead.id} value={lead.id}>
                  {lead.name} ({lead.phone})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="visit-due" className="block text-xs font-medium text-muted-foreground mb-1">When</label>
            <input
              id="visit-due"
              type="datetime-local"
              required
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <div>
            <label htmlFor="visit-notes" className="block text-xs font-medium text-muted-foreground mb-1">Notes</label>
            <textarea
              id="visit-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Location, project, contact person..."
              className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving || leads.length === 0}>
              {saving ? "Saving..." : "Schedule Visit"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
