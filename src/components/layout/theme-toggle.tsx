"use client";

import * as React from "react";
import { Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

function getThemeSnapshot(): "light" | "dark" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerThemeSnapshot(): "light" | "dark" {
  return "light";
}

export function useDashboardTheme() {
  // Theme lives on <html class="dark"> (set before paint by layout.tsx).
  // useSyncExternalStore reads it the React-blessed way — no hydration
  // mismatch, no setState-in-effect loop.
  const theme = React.useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);

  const setTheme = (next: "light" | "dark") => {
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("saarthi-theme", next);
    } catch {
      /* storage unavailable (private mode) — theme still applies */
    }
  };

  return {theme, setTheme};
}

export function ThemeToggle({ className }: { className?: string }) {
  const {theme, setTheme} = useDashboardTheme();
  const toggle = () => setTheme(theme === "light" ? "dark" : "light");
  return (
    <button
      onClick={toggle}
      aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
      title={theme === "light" ? "Dark mode" : "Light mode"}
      className={cn(
        "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-all",
        // Light mode: crisp bordered pill, dark slate moon — always visible on white.
        // Dark mode: frosted ocean pill, glowing amber sun.
        theme === "light"
          ? "border-[#0F2C59]/70 bg-white text-[#0F2C59] shadow-sm hover:bg-[#0F2C59] hover:text-white"
          : "border-sky-300/60 bg-[#102A43]/80 text-amber-300 shadow-[0_0_14px_rgba(56,189,248,0.45)] backdrop-blur hover:bg-[#1E3A5F] hover:text-amber-200",
        className,
      )}
    >
      {theme === "light" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
    </button>
  );
}
