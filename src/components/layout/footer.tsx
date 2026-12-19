"use client";

import Link from "next/link";
import { Phone, Mail, MapPin, Globe } from "lucide-react";
import { LogoBadge, BrandName } from "./logo-badge";
import { SUPPORT_PHONE, SUPPORT_PHONE_HREF, SUPPORT_EMAIL, KARYA_SAARTHI_URL } from "@/lib/site";

const footerLinks = {
  Product: [
    { href: "/features", label: "Features" },
    { href: "/demo", label: "Live Demo" },
    { href: "/how-it-works", label: "How It Works" },
  ],
  Company: [
    { href: "/contact", label: "Contact" },
    { href: "/about", label: "About Us" },
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
  ],
};

function LinkedInIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.136.92-2.063 2.063-2.063 1.14 0 2.064.927 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.272V1.729C24 .774 23.2 0 22.225 0z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231z" />
    </svg>
  );
}

function InstagramIcon({ size = 18 }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077" />
    </svg>
  );
}

const socialLinks = [
  { href: "https://www.karyasaarthi.com/", label: "Official Website — Karya Saarthi", icon: <Globe className="h-[18px] w-[18px]" />, hover: "hover:bg-[#0D9488] hover:border-[#0D9488]" },
  { href: "https://in.linkedin.com/company/karya-saarthi", label: "LinkedIn — Karya Saarthi", icon: <LinkedInIcon />, hover: "hover:bg-[#0A66C2] hover:border-[#0A66C2]" },
  { href: "https://x.com/karyasaarthi", label: "X — Karya Saarthi", icon: <XIcon />, hover: "hover:bg-slate-900 hover:border-slate-900 dark:hover:bg-sky-500 dark:hover:border-sky-500" },
  { href: "https://www.instagram.com/karyasaarthi/", label: "Instagram — Karya Saarthi", icon: <InstagramIcon />, hover: "hover:bg-gradient-to-tr hover:from-amber-500 hover:via-pink-600 hover:to-purple-600 hover:border-pink-500" },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50/90 text-slate-700 dark:border-[#2B4C73] dark:bg-[#0B192C] dark:text-slate-300">
      <div className="w-full px-4 py-10 sm:px-8 md:py-14 lg:px-12 xl:px-16">
        <div className="grid min-w-0 grid-cols-2 gap-6 sm:gap-8 md:grid-cols-4">
          <div className="col-span-2 min-w-0 space-y-5 md:col-span-1">
            <div className="flex items-center gap-3">
              <LogoBadge size={42} />
              <BrandName />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xs leading-relaxed">
              India&apos;s smartest 1-tap calling &amp; lead follow-up CRM, powered by Karya Saarthi.
            </p>
            <div className="flex items-center gap-3 pt-1">
              {socialLinks.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  title={s.label}
                  className={`w-9 h-9 rounded-full border border-slate-300 bg-[#F8FAFC] dark:border-[#2B4C73] dark:bg-[#102A43] flex items-center justify-center text-slate-700 dark:text-sky-200 hover:text-white hover:shadow-[0_0_16px_rgba(56,189,248,0.55)] hover:scale-110 transition-all ${s.hover}`}
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="mb-2 break-words text-xs font-extrabold uppercase tracking-wider text-[#0F2C59] dark:text-white">Product</h3>
            {footerLinks.Product.map((link) => (
              <Link
                key={link.href}
                href={`${link.href}?from=footer`}
                className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#0D9488] dark:hover:text-sky-300 transition-colors block"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="space-y-2.5">
            <h3 className="mb-2 break-words text-xs font-extrabold uppercase tracking-wider text-[#0F2C59] dark:text-white">Company &amp; Policies</h3>
            {footerLinks.Company.map((link) => (
              <Link
                key={link.href}
                href={`${link.href}?from=footer`}
                className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#0D9488] dark:hover:text-sky-300 transition-colors block"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="col-span-2 min-w-0 space-y-4 md:col-span-1">
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-[#0D9488] dark:text-sky-300 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Phone</p>
                <a href={SUPPORT_PHONE_HREF} aria-label={`Call us at ${SUPPORT_PHONE}`} className="text-sm font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0D9488] dark:hover:text-sky-300 transition-colors">
                  {SUPPORT_PHONE}
                </a>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-[#0D9488] dark:text-sky-300 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Email</p>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="text-sm font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0D9488] dark:hover:text-sky-300 transition-colors break-all">
                  {SUPPORT_EMAIL}
                </a>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-[#0D9488] dark:text-sky-300 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Office</p>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Karya Saarthi HQ, Delhi, India</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-300/80 dark:border-[#2B4C73] pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-center">
          <p className="min-w-0 break-words text-sm font-semibold text-slate-600 dark:text-slate-300">
            © 2026 Saarthi Calling • Powered by{" "}
            <a href={KARYA_SAARTHI_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0D9488] dark:text-sky-300 hover:underline">
              Karya Saarthi
            </a>
            . All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
