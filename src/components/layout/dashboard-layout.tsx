"use client";

import React from "react";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { LogoBadge, BrandName } from "@/components/layout/logo-badge";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Phone, Bell, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const [mobileSidebar, setMobileSidebar] = React.useState(false);
  if (pathname === "/dashboard") return <>{children}</>;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {mobileSidebar && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMobileSidebar(false)} />
      )}
      <DashboardSidebar />

      <div className={cn("flex-1 flex flex-col overflow-hidden relative z-10", mobileSidebar ? "translate-x-64" : "translate-x-0")}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 backdrop-blur px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileSidebar((p) => !p)}
              className="lg:hidden p-2 text-muted-foreground hover:bg-accent rounded-md"
              aria-label="Open sidebar"
            >
              <Phone className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <LogoBadge size={30} className="hidden sm:block" />
              <BrandName className="hidden sm:block" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search leads, clients..."
                  className="pl-9 pr-3 py-1.5 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-accent w-56"
                />
              </div>
            </div>
            <ThemeToggle />
            <button className="p-2 text-muted-foreground hover:bg-accent rounded-lg" aria-label="Notifications">
              <Bell className="h-5 w-5" />
            </button>
            <Link href="/dashboard/profile" className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-input bg-card hover:bg-accent text-sm font-medium text-foreground">
              <span className="hidden sm:block">Profile</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Bottom mobile nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background">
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
                "flex flex-col items-center gap-1 px-2 py-1.5 text-xs rounded-md transition-colors",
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
