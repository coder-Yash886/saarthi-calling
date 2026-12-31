"use client";

import React from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import type { TeamMemberRecord } from "@/types/crm";

export default function TeamAnalytics() {
  const [team, setTeam] = React.useState<TeamMemberRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let active = true;
    fetch("/api/team")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load team analytics.");
        return data;
      })
      .then((data) => {
        if (!active) return;
        setTeam(data.members ?? []);
        setError("");
      })
      .catch(() => {
        if (active) setError("Unable to load team analytics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Team Analytics</h1>
        <p className="text-muted-foreground">Track telecaller performance and conversion.</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {loading && <p className="text-sm text-muted-foreground">Loading team analytics...</p>}

      {!loading && team.length > 0 && (
        <>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {team.map((member) => (
              <MemberCard key={member.id} {...member} />
            ))}
          </div>

          <div className="lg:col-span-3 rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-bold text-foreground mb-4">Call Volume by Team Member</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={team}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="calls" fill="#0D9488" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="connects" fill="#0F2C59" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border/50 bg-muted/50 text-xs font-semibold text-muted-foreground uppercase">
                  <th className="px-6 py-3">Member</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3 text-center">Calls</th>
                  <th className="px-6 py-3 text-center">Connects</th>
                  <th className="px-6 py-3 text-center">Conversion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {team.map((m) => (
                  <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                          {memberInitials(m)}
                        </div>
                        <div className="font-medium text-foreground">{m.name}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{m.role}</td>
                    <td className="px-6 py-4 text-center text-sm font-medium text-foreground">{m.calls}</td>
                    <td className="px-6 py-4 text-center text-sm font-medium text-foreground">{m.connects}</td>
                    <td className="px-6 py-4 text-center text-sm font-medium text-accent">{m.conversion}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!loading && team.length === 0 && !error && (
        <p className="text-sm text-muted-foreground">No team members found.</p>
      )}
    </div>
  );
}

function memberInitials(member: TeamMemberRecord): string {
  if (member.avatar) return member.avatar;
  return member.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

function MemberCard({ name, role, calls, connects, conversion, avatar }: { name: string; role: string; calls: number; connects: number; conversion: number; avatar?: string | null }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
            {memberInitials({ id: "", name, role, calls, connects, conversion, avatar: avatar ?? null })}
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">{name}</p>
            <p className="text-xs text-muted-foreground">{role}</p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <StatMini label="Calls" value={calls} />
        <StatMini label="Connects" value={connects} />
        <StatMini label="Conversion" value={conversion} suffix="%" />
      </div>
    </div>
  );
}

function StatMini({ label, value, suffix }: { label: string; value: number; suffix?: string }) {
  return (
    <div className="p-3 rounded-xl border border-border/50">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-xl font-bold text-foreground">{value}{suffix ?? ""}</p>
    </div>
  );
}
