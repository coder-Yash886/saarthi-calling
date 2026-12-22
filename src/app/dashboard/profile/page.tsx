"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail, Phone, MapPin, Shield, Bell, CheckCircle2, Save, Sparkles, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function DashboardProfilePage() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [role, setRole] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [city, setCity] = React.useState("");

  const [callAlerts, setCallAlerts] = React.useState(true);
  const [followupReminders, setFollowupReminders] = React.useState(true);
  const [dailySummary, setDailySummary] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [saveError, setSaveError] = React.useState("");

  React.useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.user) return;
        const u = data.user;
        if (u.name) setName(u.name);
        if (u.role) setRole(u.role);
        if (u.email) setEmail(u.email);
        if (u.phone) setPhone(u.phone);
        if (u.city) setCity(u.city);
        if (typeof u.callAlerts === "boolean") setCallAlerts(u.callAlerts);
        if (typeof u.followupReminders === "boolean") setFollowupReminders(u.followupReminders);
        if (typeof u.dailySummary === "boolean") setDailySummary(u.dailySummary);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveError("");
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          city,
          callAlerts,
          followupReminders,
          dailySummary,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const data = await res.json();
        if (data?.user) {
          if (typeof data.user.name === "string") setName(data.user.name);
          if (typeof data.user.phone === "string") setPhone(data.user.phone);
          if (typeof data.user.city === "string") setCity(data.user.city);
        }
        window.dispatchEvent(new Event("saarthi:profile-updated"));
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        setSaveError(data.error || "Failed to save profile.");
      }
    } catch {
      setSaveError("Network error while saving profile.");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "SC";

  const inputCls =
    "w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent";

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-bold text-foreground hover:bg-accent/15 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Appearance</span>
          <ThemeToggle />
          <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="mr-1.5 h-3.5 w-3.5" /> Sign Out
          </Button>
        </div>
      </div>

      {/* Profile Header Card */}
      <div className="rounded-3xl border border-border bg-card/90 backdrop-blur-xl p-6 sm:p-8 shadow-[0_18px_40px_-15px_rgba(15,44,89,0.14)] dark:shadow-[0_18px_40px_-15px_rgba(0,0,0,0.5)]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F2C59] to-[#0D9488] text-2xl font-extrabold text-white shadow-lg">
            {initials}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{name}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-3 w-3" /> Active
              </span>
            </div>
            <p className="text-sm font-semibold text-[#0D9488] dark:text-sky-300">{role}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" /> {email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" /> {phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> {city}
              </span>
            </div>
          </div>
        </div>
      </div>

      {saved && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-300 dark:border-emerald-400/40 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-sm font-bold text-emerald-800 dark:text-emerald-200 animate-toast-in"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" /> Profile preferences saved.
        </div>
      )}
      {saveError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-300 dark:border-red-400/40 bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm font-bold text-red-700 dark:text-red-300"
        >
          {saveError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Edit Profile Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 rounded-3xl border border-border bg-card/90 backdrop-blur-xl p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <Shield className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-extrabold text-foreground">Edit Profile Details</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="prof-name" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Full Name
              </label>
              <input id="prof-name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="prof-role" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Role
              </label>
              <input id="prof-role" value={role} readOnly className={`${inputCls} opacity-70 cursor-not-allowed`} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="prof-email" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Work Email
              </label>
              <input id="prof-email" type="email" value={email} readOnly className={`${inputCls} opacity-70 cursor-not-allowed`} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="prof-phone" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Phone Number
              </label>
              <input id="prof-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="prof-city" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                City / Territory
              </label>
              <input id="prof-city" value={city} onChange={(e) => setCity(e.target.value)} className={inputCls} />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button type="submit" className="font-bold">
              <Save className="mr-2 h-4 w-4" /> Save Changes
            </Button>
          </div>
        </form>

        {/* Notification Preferences */}
        <div className="rounded-3xl border border-border bg-card/90 backdrop-blur-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <Bell className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-extrabold text-foreground">Notifications</h2>
          </div>

          <div className="space-y-3">
            {[
              {
                label: "1-Tap Call Alerts",
                desc: "Instant ring & missed call popups",
                checked: callAlerts,
                onChange: setCallAlerts,
              },
              {
                label: "Follow-up Reminders",
                desc: "15-min before scheduled callbacks",
                checked: followupReminders,
                onChange: setFollowupReminders,
              },
              {
                label: "Daily Email Digest",
                desc: "End-of-day call & pipeline summary",
                checked: dailySummary,
                onChange: setDailySummary,
              },
            ].map((pref) => (
              <label
                key={pref.label}
                className="flex items-start justify-between gap-3 rounded-2xl border border-border/70 bg-background/60 p-3 cursor-pointer hover:bg-accent/10 transition-colors"
              >
                <div>
                  <p className="text-sm font-bold text-foreground">{pref.label}</p>
                  <p className="text-xs text-muted-foreground">{pref.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={pref.checked}
                  onChange={(e) => pref.onChange(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-input accent-[#0D9488]"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
