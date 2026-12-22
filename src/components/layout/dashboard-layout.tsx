"use client";

import React from "react";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { LogoBadge, BrandName } from "@/components/layout/logo-badge";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Phone, Bell, Search, User, CheckCheck, Clock, PhoneIncoming } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface DashboardSearchContextValue {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

const DashboardSearchContext = React.createContext<DashboardSearchContextValue>({
  searchQuery: "",
  setSearchQuery: () => {},
});

export function useDashboardSearch() {
  return React.useContext(DashboardSearchContext);
}

interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  type: "call" | "followup";
  href: string;
}

interface ApiFollowUp {
  id: string;
  leadName: string;
  type: string;
  dueAt: string;
  status: string;
  createdAt?: string;
}

interface ApiCallLog {
  id: string;
  phone: string;
  disposition: string;
  durationSeconds: number;
  createdAt: string;
  lead?: { name?: string } | null;
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return "";
  const timestamp = new Date(iso).getTime();
  if (Number.isNaN(timestamp)) return "";
  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) return "just now";
  const minutes = Math.floor(diffSeconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1d ago" : `${days}d ago`;
}

function formatCallDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0s";
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return minutes > 0 ? `${minutes}m ${remaining}s` : `${remaining}s`;
}

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileSidebar, setMobileSidebar] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);
  const notifRef = React.useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  React.useEffect(() => {
    let active = true;

    async function loadNotifications() {
      try {
        const [followUpsRes, callsRes] = await Promise.all([
          fetch("/api/followups"),
          fetch("/api/calls"),
        ]);
        if (!active) return;

        const followUpsData = followUpsRes.ok ? await followUpsRes.json() : {};
        const callsData = callsRes.ok ? await callsRes.json() : {};
        if (!active) return;

        const followUps: ApiFollowUp[] = Array.isArray(followUpsData.followUps)
          ? followUpsData.followUps
          : [];
        const calls: ApiCallLog[] = Array.isArray(callsData.calls) ? callsData.calls : [];

        const followUpItems: NotificationItem[] = followUps
          .filter((fu) => fu.status !== "done")
          .sort((a, b) => (a.status === "overdue" ? -1 : 0) - (b.status === "overdue" ? -1 : 0))
          .slice(0, 4)
          .map((fu) => ({
            id: `fu-${fu.id}`,
            title: `${fu.status === "overdue" ? "Overdue follow-up" : "Follow-up"}: ${fu.leadName}`,
            detail: `${fu.type === "visit" ? "Visit" : fu.type === "whatsapp" ? "WhatsApp" : "Call"} • Due ${fu.dueAt}`,
            time: fu.status === "overdue" ? "overdue" : formatRelativeTime(fu.createdAt),
            unread: true,
            type: "followup",
            href: "/dashboard/followups",
          }));

        const callItems: NotificationItem[] = calls.slice(0, 4).map((call) => ({
          id: `call-${call.id}`,
          title: `Call logged: ${call.lead?.name || call.phone}`,
          detail: `${call.disposition} • ${formatCallDuration(call.durationSeconds)}`,
          time: formatRelativeTime(call.createdAt),
          unread: false,
          type: "call",
          href: "/dashboard/leads",
        }));

        setNotifications([...followUpItems, ...callItems].slice(0, 8));
      } catch {
        if (active) setNotifications([]);
      }
    }

    void loadNotifications();
    return () => {
      active = false;
    };
  }, [pathname]);

  React.useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener("mousedown", onDocClick);
    }
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [notifOpen]);

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }

  function openNotification(n: NotificationItem) {
    setNotifications((prev) =>
      prev.map((item) => (item.id === n.id ? { ...item, unread: false } : item)),
    );
    setNotifOpen(false);
    router.push(n.href);
  }

  return (
    <DashboardSearchContext.Provider value={{ searchQuery, setSearchQuery }}>
      <div className="flex h-screen w-full max-w-full min-w-0 bg-background overflow-hidden">
        {mobileSidebar && (
          <div
            className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileSidebar(false)}
          />
        )}
        <DashboardSidebar mobileOpen={mobileSidebar} onCloseMobile={() => setMobileSidebar(false)} />

        <div className="flex-1 flex min-w-0 flex-col overflow-hidden relative z-10 lg:pl-64">
          <header className="sticky top-0 z-30 flex h-16 shrink-0 min-w-0 items-center justify-between gap-2 border-b border-border bg-background/85 px-3 backdrop-blur-md sm:px-6">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebar((p) => !p)}
                className="lg:hidden p-2 text-muted-foreground hover:bg-accent/15 hover:text-foreground rounded-lg transition-colors"
                aria-label="Open sidebar"
              >
                <Phone className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2 lg:hidden">
                <LogoBadge size={28} />
                <BrandName className="hidden sm:block" />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              <div className="hidden min-w-0 flex-1 items-center justify-end sm:flex">
                <div className="relative w-48 md:w-64 min-w-0">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search leads, clients..."
                    aria-label="Search leads and clients"
                    className="w-full min-w-0 pl-9 pr-3 py-1.5 text-sm rounded-xl border border-input bg-card/80 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </div>
              <ThemeToggle />
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((p) => !p)}
                  className="relative p-2 text-muted-foreground hover:bg-accent/15 hover:text-foreground rounded-xl transition-colors"
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-background" />
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-2xl p-3 z-50 animate-toast-in">
                    <div className="flex items-center justify-between px-1 pb-2 border-b border-border">
                      <span className="text-sm font-extrabold text-foreground">
                        Notifications {unreadCount > 0 && `(${unreadCount})`}
                      </span>
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0D9488] dark:text-sky-300 hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Mark all as read
                      </button>
                    </div>
                    <div className="mt-2 space-y-1.5 max-h-72 overflow-y-auto">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => openNotification(n)}
                          className={cn(
                            "flex items-start gap-2.5 rounded-xl p-2.5 text-left transition-colors cursor-pointer",
                            n.unread ? "bg-sky-500/10 hover:bg-sky-500/15" : "hover:bg-muted/60",
                          )}
                        >
                          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            {n.type === "call" ? <PhoneIncoming className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-foreground truncate">{n.title}</p>
                            <p className="text-[11px] text-muted-foreground line-clamp-2">{n.detail}</p>
                            <p className="mt-0.5 text-[10px] font-semibold text-muted-foreground">{n.time}</p>
                          </div>
                          {n.unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-sky-500" />}
                        </div>
                      ))}
                      {notifications.length === 0 && (
                        <p className="px-1 py-4 text-center text-xs text-muted-foreground">
                          No recent activity yet.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <Link
                href="/dashboard/profile"
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-input bg-card hover:bg-accent/15 text-sm font-semibold text-foreground transition-colors"
              >
                <User className="h-4 w-4 text-primary" />
                <span className="hidden sm:block">Profile</span>
              </Link>
            </div>
          </header>

          <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-4 pb-24 sm:p-6 lg:p-8 lg:pb-8">
            {children}
          </main>
        </div>

      {/* Bottom mobile nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/95 backdrop-blur-md">
        <div className="flex justify-around px-2 py-2">
          {[
            { href: "/dashboard", label: "Home", icon: HomeIcon, active: pathname === "/dashboard" },
            { href: "/dashboard/leads", label: "Dialer", icon: PhoneIcon, active: pathname === "/dashboard/leads" },
            { href: "/dashboard/followups", label: "Follow-Ups", icon: ClockIcon, active: pathname === "/dashboard/followups" },
            { href: "/dashboard/pipeline", label: "Pipeline", icon: KanbanIcon2, active: pathname === "/dashboard/pipeline" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-1.5 text-xs rounded-md transition-colors",
                item.active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-accent",
              )}
            >
              <item.icon className={cn("h-4 w-4", item.active && "text-primary-foreground")} />
              <span className={cn(item.active ? "font-semibold" : "font-medium")}>{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
    </DashboardSearchContext.Provider>
  );
}

function HomeIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
  );
}
function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
  );
}
function ClockIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
  );
}
function KanbanIcon2({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
  );
}
