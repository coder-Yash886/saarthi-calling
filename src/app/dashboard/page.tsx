"use client";

import React from "react";
import Link from "next/link";
import { Phone, Clock, Users, DollarSign, X, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDashboardSearch } from "@/components/layout/dashboard-layout";
import type { CallLogRecord, FollowUpRecord, LeadRecord, TeamMemberRecord } from "@/types/crm";

function formatCurrency(value: number): string {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)} Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)} L`;
  return `₹${value.toLocaleString("en-IN")}`;
}

function isToday(dateString: string): boolean {
  const date = new Date(dateString);
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export default function DashboardOverview() {
  const { searchQuery } = useDashboardSearch();
  const [leads, setLeads] = React.useState<LeadRecord[]>([]);
  const [followUps, setFollowUps] = React.useState<FollowUpRecord[]>([]);
  const [team, setTeam] = React.useState<TeamMemberRecord[]>([]);
  const [calls, setCalls] = React.useState<CallLogRecord[]>([]);
  const [loadError, setLoadError] = React.useState("");
  const [addLeadOpen, setAddLeadOpen] = React.useState(false);
  const [leadName, setLeadName] = React.useState("");
  const [leadPhone, setLeadPhone] = React.useState("");
  const [leadCity, setLeadCity] = React.useState("");
  const [leadStatus, setLeadStatus] = React.useState("new");
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState("");
  const [toastMsg, setToastMsg] = React.useState("");

  const [reloadToken, setReloadToken] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/leads"),
      fetch("/api/followups"),
      fetch("/api/team"),
      fetch("/api/calls"),
    ])
      .then(async ([leadsRes, followUpsRes, teamRes, callsRes]) => {
        if (!leadsRes.ok || !followUpsRes.ok || !teamRes.ok || !callsRes.ok) {
          throw new Error("Unable to load dashboard data.");
        }
        const [leadsData, followUpsData, teamData, callsData] = await Promise.all([
          leadsRes.json(),
          followUpsRes.json(),
          teamRes.json(),
          callsRes.json(),
        ]);
        if (!active) return;
        setLeads(leadsData.leads ?? []);
        setFollowUps(followUpsData.followUps ?? []);
        setTeam(teamData.members ?? []);
        setCalls(callsData.calls ?? []);
        setLoadError("");
      })
      .catch(() => {
        if (active) setLoadError("Unable to load dashboard data. Please refresh the page.");
      });
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const overdueCount = followUps.filter((f) => f.status === "overdue").length;
  const pendingCount = followUps.filter((f) => f.status === "pending").length;
  const callsToday = calls.filter((call) => isToday(call.createdAt)).length;
  const pipelineValue = leads
    .filter((lead) => lead.status !== "closed-lost")
    .reduce((sum, lead) => sum + (lead.value || 0), 0);

  const kpiCards = [
    {
      label: "Total Leads",
      value: String(leads.length),
      change: `${leads.filter((l) => l.status === "new").length} new`,
      icon: Users,
      tColor: "text-primary",
    },
    {
      label: "Calls Today",
      value: String(callsToday),
      change: `${calls.length} logged total`,
      icon: Phone,
      tColor: "text-accent",
    },
    {
      label: "Pending Follow-Ups",
      value: String(pendingCount),
      change: `${overdueCount} overdue`,
      icon: Clock,
      tColor: "text-highlight",
    },
    {
      label: "Pipeline Value",
      value: formatCurrency(pipelineValue),
      change: `${leads.length} leads tracked`,
      icon: DollarSign,
      tColor: "text-primary",
    },
  ];

  async function handleAddLead(e: React.FormEvent) {
    e.preventDefault();
    if (!leadName.trim() || !leadPhone.trim()) {
      setFormError("Name and phone number are required.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: leadName.trim(),
          phone: leadPhone.trim(),
          city: leadCity.trim() || "India",
          status: leadStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to add lead.");
        return;
      }
      setToastMsg(`Added lead "${leadName.trim()}" (${leadCity.trim() || "India"})`);
      setLeadName("");
      setLeadPhone("");
      setLeadCity("");
      setLeadStatus("new");
      setAddLeadOpen(false);
      setReloadToken((n) => n + 1);
      setTimeout(() => setToastMsg(""), 3500);
    } catch {
      setFormError("Network error while adding lead.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Dashboard Overview</h1>
          <p className="text-muted-foreground">Welcome back. Here is what happened today.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/dashboard/leads">
            <Button variant="outline">
              <Phone className="mr-2 h-4 w-4" /> New Call
            </Button>
          </Link>
          <Button onClick={() => setAddLeadOpen(true)} className="shadow-lg shadow-accent/25">
            Add Lead
          </Button>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm font-bold text-red-700 dark:text-red-300"
        >
          {loadError}
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-300 dark:border-emerald-400/40 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-sm font-bold text-emerald-800 dark:text-emerald-200 animate-toast-in"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {toastMsg}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <KPICard key={card.label} {...card} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <QuickPanel
            followUps={followUps}
            overdueCount={overdueCount}
            pendingCount={pendingCount}
            searchQuery={searchQuery}
          />
        </div>
        <div>
          <TeamPanel team={team} searchQuery={searchQuery} />
        </div>
      </div>

      {addLeadOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dash-add-lead-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl animate-toast-in">
            <div className="flex items-center justify-between mb-4">
              <h2 id="dash-add-lead-title" className="text-lg font-extrabold text-foreground">
                Add New Lead
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAddLeadOpen(false);
                  setFormError("");
                }}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {formError && (
              <p role="alert" className="mb-4 rounded-lg border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-700 dark:text-red-300">
                {formError}
              </p>
            )}
            <form onSubmit={handleAddLead} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Full Name *</label>
                <input
                  required
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Phone Number *</label>
                <input
                  required
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  placeholder="+91 XXXXX XXXXX"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">City</label>
                  <input
                    value={leadCity}
                    onChange={(e) => setLeadCity(e.target.value)}
                    placeholder="e.g. Delhi"
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Status</label>
                  <select
                    value={leadStatus}
                    onChange={(e) => setLeadStatus(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="new">New Lead</option>
                    <option value="contacted">Contacted</option>
                    <option value="site-visit">Site Visit</option>
                    <option value="negotiation">Negotiation</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setAddLeadOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Lead"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function KPICard({ label, value, change, icon: Icon, tColor }: { label: string; value: string; change: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; tColor: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className={`text-xs font-medium ${tColor}`}>{change}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-muted/50 flex items-center justify-center">
          <Icon className="h-5 w-5 text-muted-foreground" />
        </div>
      </div>
    </div>
  );
}

function QuickPanel({
  followUps,
  overdueCount,
  pendingCount,
  searchQuery,
}: {
  followUps: FollowUpRecord[];
  overdueCount: number;
  pendingCount: number;
  searchQuery: string;
}) {
  const filtered = followUps.filter(
    (fu) =>
      !searchQuery.trim() ||
      fu.leadName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      fu.status.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-lg font-bold text-foreground mb-4">Today&apos;s Follow-Ups</h2>
      <div className="grid gap-3 md:grid-cols-2 mb-6">
        <StatMini label="Overdue" value={overdueCount} tColor="text-red-600 dark:text-red-400" />
        <StatMini label="Pending" value={pendingCount} tColor="text-accent" />
      </div>
      <div className="space-y-3">
        {filtered.slice(0, 5).map((fu) => (
          <FollowUpRow key={fu.id} leadName={fu.leadName} dueAt={fu.dueAt} status={fu.status} type={fu.type} />
        ))}
        {filtered.length === 0 && (
          <p className="text-sm text-muted-foreground">No follow-ups found.</p>
        )}
      </div>
      <div className="mt-4">
        <Link
          href="/dashboard/followups"
          className="text-sm font-medium text-accent hover:underline block"
        >
          View all follow-ups →
        </Link>
      </div>
    </div>
  );
}

function StatMini({ label, value, tColor }: { label: string; value: number; tColor: string }) {
  return (
    <div className="p-3 rounded-xl border border-border/50">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`text-xl font-bold ${tColor}`}>{value}</p>
    </div>
  );
}

function FollowUpRow({ leadName, dueAt, status, type }: { leadName: string; dueAt: string; status: string; type: string }) {
  const statusColor = status === "overdue" ? "text-red-600 dark:text-red-400" : "text-accent";
  return (
    <div className="flex items-center justify-between gap-2 p-2 rounded-lg border border-border/50 bg-muted/30 text-xs">
      <div className="flex items-center gap-2 overflow-hidden">
        <span className="text-muted-foreground">{type === "whatsapp" ? "💬" : "📞"}</span>
        <span className="font-medium text-foreground truncate max-w-[90px]">{leadName}</span>
      </div>
      <div className="flex items-center gap-1">
        <span className={`font-medium ${statusColor}`}>{status}</span>
        <span className="text-muted-foreground">{dueAt}</span>
      </div>
    </div>
  );
}

function TeamPanel({ team, searchQuery }: { team: TeamMemberRecord[]; searchQuery: string }) {
  const filteredTeam = team.filter(
    (m) =>
      !searchQuery.trim() ||
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.role.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-lg font-bold text-foreground mb-4">Team Performance</h2>
      <div className="space-y-3">
        {filteredTeam.map((member) => (
          <TeamRow key={member.id} {...member} />
        ))}
        {filteredTeam.length === 0 && (
          <p className="text-sm text-muted-foreground">No team members found.</p>
        )}
      </div>
    </div>
  );
}

function TeamRow({ name, role, calls, conversion, avatar }: { name: string; role: string; calls: number; conversion: number; avatar: string | null }) {
  const initials = avatar || name.split(" ").filter(Boolean).slice(0, 2).map((n) => n[0]).join("").toUpperCase();
  return (
    <div className="flex items-center justify-between gap-3 p-2 rounded-lg border border-border/50 hover:bg-accent/30 transition-colors">
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
          {initials}
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">{name}</p>
          <p className="text-xs text-muted-foreground">{role}</p>
        </div>
      </div>
      <div className="text-right hidden sm:block">
        <p className="text-xs font-medium text-foreground">{calls}</p>
        <p className="text-[10px] text-muted-foreground">Calls</p>
      </div>
      <div className="text-right hidden md:block">
        <p className="text-xs font-medium text-foreground">{conversion}%</p>
        <p className="text-[10px] text-muted-foreground">Conversion</p>
      </div>
    </div>
  );
}
