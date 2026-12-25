"use client";

import React from "react";
import { Clock, Phone, MessageCircle, MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FollowUpRecord, LeadRecord } from "@/types/crm";

type Tab = "today" | "overdue" | "upcoming";

const tabs: { id: Tab; label: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>> }[] = [
  { id: "today", label: "Today", icon: Clock },
  { id: "overdue", label: "Overdue", icon: X },
  { id: "upcoming", label: "Upcoming", icon: MapPin },
];

export default function FollowUps() {
  const [tab, setTab] = React.useState<Tab>("today");
  const [followUps, setFollowUps] = React.useState<FollowUpRecord[]>([]);
  const [leads, setLeads] = React.useState<LeadRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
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
          throw new Error(followUpsData.error || "Failed to load follow-ups.");
        }
        if (!active) return;
        setFollowUps(followUpsData.followUps ?? []);
        if (leadsRes.ok) setLeads(leadsData.leads ?? []);
        setError("");
      })
      .catch(() => {
        if (active) setError("Unable to load follow-ups.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const filtered = followUps.filter((fu) => {
    if (fu.status === "done" || fu.bucket === "done") return false;
    if (tab === "overdue") return fu.bucket === "overdue" || fu.status === "overdue";
    if (tab === "today") return fu.bucket === "today";
    return fu.bucket === "upcoming" || fu.bucket === "needs_date";
  });

  async function toggleDone(fu: FollowUpRecord) {
    try {
      const res = await fetch("/api/followups", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: fu.id,
          status: fu.status === "done" ? "pending" : "done",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update follow-up.");
        return;
      }
      setReloadToken((n) => n + 1);
    } catch {
      setError("Network error while updating follow-up.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Follow-Ups</h1>
          <p className="text-muted-foreground">Never miss a lead. Automated reminders with WhatsApp triggers.</p>
        </div>
        <Button className="shadow-lg shadow-accent/25" onClick={() => setModalOpen(true)}>Log Follow-Up</Button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="flex gap-2 rounded-xl border border-border bg-background p-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border/50 bg-muted/50 text-xs font-semibold text-muted-foreground uppercase">
              <th className="px-6 py-3">Lead</th>
              <th className="px-6 py-3">Type</th>
              <th className="px-6 py-3">Due</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {!loading && filtered.map((fu) => (
              <tr key={fu.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-6 py-4">
                  <div className="font-medium text-foreground">{fu.leadName}</div>
                  <div className="text-xs text-muted-foreground">{fu.phone}</div>
                </td>
                <td className="px-6 py-4">
                  <span className="flex items-center gap-1 text-xs">
                    {fu.type === "whatsapp" ? <MessageCircle className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
                    {fu.type === "visit" ? "Visit" : fu.type === "whatsapp" ? "WhatsApp" : "Call"}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm font-medium text-foreground">{fu.dueAt}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-[10px] font-bold ${
                    fu.bucket === "overdue" || fu.status === "overdue"
                      ? "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                      : fu.bucket === "needs_date"
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                        : "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                  }`}>
                    {fu.bucket === "overdue" ? "overdue" : fu.bucket === "needs_date" ? "needs date" : fu.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <Button size="sm" variant="outline" className="w-full" onClick={() => { void toggleDone(fu); }}>
                    Mark {fu.status === "done" ? "Pending" : "Done"}
                  </Button>
                </td>
              </tr>
            ))}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                  No follow-ups {tab === "overdue" ? "overdue" : tab === "upcoming" ? "upcoming" : "for today"}.
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                  Loading follow-ups...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <LogFollowUpModal
          leads={leads}
          onClose={() => setModalOpen(false)}
          onCreated={() => {
            setModalOpen(false);
            setReloadToken((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}

function LogFollowUpModal({
  leads,
  onClose,
  onCreated,
}: {
  leads: LeadRecord[];
  onClose: () => void;
  onCreated: () => void | Promise<void>;
}) {
  const [leadId, setLeadId] = React.useState(leads[0]?.id ?? "");
  const [type, setType] = React.useState("call");
  const [dueAt, setDueAt] = React.useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T10:00`;
  });
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!leadId || !dueAt) {
      setError("Please select a lead and due date/time.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/followups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, type, dueAt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create follow-up.");
        return;
      }
      await onCreated();
    } catch {
      setError("Network error while creating follow-up.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
        <h2 className="text-lg font-bold text-foreground mb-4">Log Follow-Up</h2>
        {leads.length === 0 && (
          <p className="mb-4 text-sm text-muted-foreground">Add a lead first before logging a follow-up.</p>
        )}
        {error && (
          <p role="alert" className="mb-4 rounded-lg border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Lead</label>
            <select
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
            <label className="block text-xs font-medium text-muted-foreground mb-1">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent"
            >
              <option value="call">Call</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="visit">Visit</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Due Date &amp; Time</label>
            <input
              type="datetime-local"
              required
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving || leads.length === 0}>
              {saving ? "Saving..." : "Save Follow-Up"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
