"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Phone,
  Clock,
  Home,
  Briefcase,
  BarChart3,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { LogoBadge } from "./logo-badge";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard Overview", icon: Home },
  { href: "/dashboard/leads", label: "Leads & Calls", icon: Phone },
  { href: "/dashboard/followups", label: "Follow-Ups", icon: Clock },
  { href: "/dashboard/visits", label: "Meetings / Visits", icon: Briefcase },
  { href: "/dashboard/pipeline", label: "Deals Pipeline", icon: KanbanIcon },
  { href: "/dashboard/team", label: "Team Analytics", icon: BarChart3 },
];

function KanbanIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
    </svg>
  );
}

interface DashboardSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface SidebarUser {
  name: string;
  email: string;
  role?: string;
  avatar?: string | null;
}

export function DashboardSidebar({ mobileOpen = false, onCloseMobile }: DashboardSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = React.useState<SidebarUser | null>(null);

  React.useEffect(() => {
    let active = true;

    function loadUser() {
      fetch("/api/auth/me")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!active || !data?.user) return;
          setUser({
            name: data.user.name || "User",
            email: data.user.email || "",
            role: data.user.role || "TELECALLER",
            avatar: data.user.avatar || null,
          });
        })
        .catch(() => {});
    }

    loadUser();
    window.addEventListener("saarthi:profile-updated", loadUser);
    return () => {
      active = false;
      window.removeEventListener("saarthi:profile-updated", loadUser);
    };
  }, []);

  async function handleSignOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  const initials =
    user?.avatar ||
    (user?.name || "SC")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") ||
    "SC";

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card/95 backdrop-blur-xl border-r border-border shadow-xl lg:shadow-none transition-transform duration-300 ease-out lg:translate-x-0 lg:z-30",
        mobileOpen ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-5 h-16 border-b border-border">
          <Link href="/dashboard" className="flex items-center gap-3" onClick={onCloseMobile}>
            <LogoBadge size={34} />
            <span className="font-extrabold tracking-tight text-foreground">
              Saarthi Calling
            </span>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md"
            aria-label="Close sidebar"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="18" y1="18" x2="6" y2="6" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {[
            ...navItems,
            ...(user?.role?.toUpperCase() === "ADMIN"
              ? [{ href: "/dashboard/admin", label: "Manage Users", icon: ShieldCheck }]
              : []),
          ].map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 text-sm font-semibold rounded-xl transition-all",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-accent/15 hover:text-foreground",
                )}
              >
                <Icon className={cn("h-5 w-5 shrink-0", active && "text-primary-foreground")} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="px-4 py-4 border-t border-border">
          <div className="flex items-center gap-3 p-2 rounded-lg border border-border/50 hover:bg-accent/50 transition-colors">
            <div className="h-8 w-8 shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
              {initials}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-foreground truncate">
                {user?.name || "Loading..."}
              </span>
              <span className="text-xs text-muted-foreground truncate">
                {user?.email || " "}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              void handleSignOut();
            }}
            className="mt-3 inline-flex w-full items-center justify-center text-sm font-medium text-destructive hover:bg-destructive/50 rounded-lg px-3 py-2 transition-colors"
          >
            <LogOut className="h-4 w-4 mr-2" /> Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
