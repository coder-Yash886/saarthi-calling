"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, User, ArrowRight } from "lucide-react";
import { LogoBadge, BrandName } from "./logo-badge";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/demo", label: "Live CRM Demo" },
  { href: "/contact", label: "Contact" },
];

/**
 * Desktop nav only at xl (>=1280px). Between 768–1280px the brand +
 * 6 links + Login + Start Free + toggle used to collide and wrap
 * (the split-screen overlap bug), so that range gets the drawer.
 */
export function Navbar() {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 w-full border-b border-slate-300/80 bg-white/95 backdrop-blur-xl shadow-sm dark:border-[#2B4C73] dark:bg-[#0B192C]/95">
      <div className="flex w-full items-center justify-between gap-6 px-4 py-3 sm:px-8 lg:px-12 xl:gap-10 xl:px-16">
        <Link href="/" className="flex min-w-0 items-center gap-3 shrink-0" onClick={() => setOpen(false)}>
          <LogoBadge size={40} />
          <BrandName className="hidden min-[420px]:flex" />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 xl:flex xl:gap-10">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap text-[15px] xl:text-[17px] font-bold tracking-wide transition-colors relative group ${
                  active
                    ? "text-[#0D9488] dark:text-sky-300"
                    : "text-[#0F2C59] dark:text-slate-100 hover:text-[#0D9488] dark:hover:text-sky-300"
                }`}
              >
                <span className="relative">
                  {link.label}
                  <span
                    className={`absolute -bottom-[2px] left-0 right-0 h-[2px] bg-[#0D9488] dark:bg-sky-300 origin-left transition-transform duration-300 ${
                      active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-3 xl:flex">
          <ThemeToggle />
          <Link href="/login">
            <Button
              size="sm"
              className="flex items-center gap-1.5 border-2 border-[#0F2C59] bg-transparent text-[#0F2C59] hover:bg-[#0F2C59] hover:text-white dark:border-sky-300/70 dark:text-sky-200 dark:hover:bg-sky-400 dark:hover:text-[#0B192C] font-bold px-4 py-2 rounded-xl transition-all"
            >
              <User className="h-4 w-4" /> Login
            </Button>
          </Link>
          <Link href="/contact">
            <Button
              size="sm"
              className="flex items-center gap-1.5 bg-gradient-to-r from-[#0D9488] to-[#0F766E] hover:from-[#0F766E] hover:to-[#0F2C59] text-white font-extrabold px-5 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-2 xl:hidden">
          <ThemeToggle />
          <button
            onClick={() => setOpen(!open)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#0F2C59]/70 text-[#0F2C59] dark:border-sky-300/60 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-[#1E3A5F] transition-colors"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="xl:hidden border-t border-slate-300/80 dark:border-[#2B4C73] bg-white dark:bg-[#0B192C]">
          <div className="px-4 py-3 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`block text-[15px] font-bold tracking-wide px-3 py-2.5 rounded-lg transition-colors ${
                  pathname === link.href
                    ? "text-[#0D9488] dark:text-sky-300 bg-teal-50 dark:bg-[#102A43]"
                    : "text-[#0F2C59] dark:text-slate-100 hover:text-[#0D9488] dark:hover:text-sky-300 hover:bg-slate-50 dark:hover:bg-[#102A43]"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="flex gap-2 px-3 pt-3 pb-1">
              <Link href="/login" onClick={() => setOpen(false)} className="flex-1">
                <Button variant="outline" className="w-full font-bold">
                  <User className="mr-2 h-4 w-4" /> Login
                </Button>
              </Link>
              <Link href="/contact" onClick={() => setOpen(false)} className="flex-1">
                <Button className="w-full font-extrabold bg-gradient-to-r from-[#0D9488] to-[#0F766E] hover:from-[#0F766E] hover:to-[#0F2C59] text-white">
                  Get Started <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
