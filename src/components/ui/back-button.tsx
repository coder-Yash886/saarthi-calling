"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/**
 * Prominent Back button that navigates to the previous page via router.back(),
 * falling back to `href` (default `/`) if there is no browser history.
 */
export function BackButton({
  label = "Back",
  href = "/",
  className = "",
}: {
  label?: string;
  href?: string;
  className?: string;
}) {
  const router = useRouter();

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(href);
    }
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      className={`inline-flex items-center gap-1.5 text-sm font-extrabold tracking-wide text-[#0F2C59] dark:text-sky-100 hover:text-[#0D9488] dark:hover:text-sky-300 transition-all px-3.5 py-2 rounded-xl border border-slate-300/80 dark:border-[#2B4C73] bg-white/85 dark:bg-[#102A43]/85 backdrop-blur-md shadow-sm hover:shadow-md cursor-pointer ${className}`}
    >
      <ArrowLeft className="h-4 w-4" /> {label}
    </button>
  );
}
