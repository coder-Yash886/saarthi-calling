"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "./navbar";
import { Footer } from "./footer";

import { VisualEffects } from "./visual-effects";

export function PublicChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/dashboard" || pathname === "/login" || pathname === "/" || pathname === "/saarthi-calling") return <>{children}</>;

  if (pathname?.startsWith("/dashboard")) {
    return <><VisualEffects />{children}</>;
  }

  return (
    <>
      <VisualEffects />
      <div className="flex min-h-screen w-full flex-col bg-background">
      <Navbar />
      {/* Navbar + Footer render on every public route, including Login / Sign In / Start Free */}
      <div className="h-16" />
      {children}
      <Footer />
      </div>
    </>
  );
}
