"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Mail } from "lucide-react";

function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

const groups = [
  { title: "Features", links: [["Leads and pipeline", "https://crm.karyasaarthi.com/leads"], ["Deals", "https://crm.karyasaarthi.com/deals"], ["Tasks and calendar", "https://crm.karyasaarthi.com/tasks"], ["Roles", "https://crm.karyasaarthi.com/roles"]] },
  { title: "Solutions", links: [["Saarthi Calling", "/"], ["Services", "https://crm.karyasaarthi.com/services"], ["Projects", "https://crm.karyasaarthi.com/projects"], ["Reports", "https://crm.karyasaarthi.com/reports"], ["Forecasts", "https://crm.karyasaarthi.com/forecasts"]] },
  { title: "Workspace / Modules", links: [["Dashboard", "/dashboard"], ["Clients", "https://crm.karyasaarthi.com/clients"], ["Quotes", "https://crm.karyasaarthi.com/quotes"], ["Invoices", "https://crm.karyasaarthi.com/invoices"], ["Payments", "https://crm.karyasaarthi.com/payments"], ["Tasks", "https://crm.karyasaarthi.com/tasks"]] },
  { title: "Documentation / Resources", links: [["Documentation", "https://crm.karyasaarthi.com/services"], ["Helpdesk", "https://crm.karyasaarthi.com/cases"], ["Integrations", "https://crm.karyasaarthi.com/integrations"], ["Activity logs", "https://crm.karyasaarthi.com/activity-logs"], ["Marketing", "https://crm.karyasaarthi.com/marketing"]] },
];

type HeaderProps = {
  callingLinks?: readonly (readonly [label: string, href: string])[];
  children?: React.ReactNode;
};

export default function CrmLandingHeader({ callingLinks, children }: HeaderProps) {
  const calling = callingLinks !== undefined;
  const reduced = useReducedMotion();
  const [active, setActive] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const close = () => { setActive(null); setMobile(false); };
  return <header className="landing-header ks-clean-header">
    <div className="ks-clean-header-inner">
      <Link href="/" className="ks-gateway-brand" onClick={close}>
        <Image unoptimized src="/images/karya-saarthi-logo.png" alt="" width={48} height={48} />
        {calling ? <strong>Saarthi Calling</strong> : <span><strong>Karya Saarthi <small className="ks-crm-label">CRM</small></strong><small>Your Trusted Work Companion</small></span>}
      </Link>
      <nav className={`ks-clean-nav ${mobile ? "is-open" : ""}`} aria-label="Main navigation"
        onKeyDown={e => { if (e.key === "Escape") close(); }}>
        {callingLinks ? callingLinks.map(([label, url]) => <a key={url} href={url} onClick={close}>{label}</a>) : <>
        {groups.map(group => <div className="ks-clean-group" key={group.title}
          onMouseEnter={() => { if (window.matchMedia("(hover: hover)").matches) setActive(group.title); }}
          onMouseLeave={() => setActive(null)}
          onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setActive(null); }}>
          <button type="button" aria-expanded={active === group.title}
            onClick={e => {
              if (e.detail > 0 && window.matchMedia("(hover: hover)").matches) setActive(group.title);
              else setActive(active === group.title ? null : group.title);
            }}>
            {active === group.title && <motion.span className="ks-nav-highlight" layoutId="ks-nav-highlight"
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="ks-nav-label">{group.title}</span><span className="ks-chevron" aria-hidden />
          </button>
          <AnimatePresence>
            {active === group.title && <motion.div className="ks-clean-menu ks-motion-menu"
              initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: reduced ? 0 : 0.18, ease: [0.2, 0.7, 0.2, 1] }}>
              {group.links.map(([label, href], i) => <motion.div key={href}
                initial={reduced ? false : { opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.18, delay: reduced ? 0 : i * 0.025 }}>
                <Link href={href} onClick={close}>{label}</Link>
              </motion.div>)}
            </motion.div>} 
          </AnimatePresence>
        </div>)}
        <div className="ks-mobile-contacts">
          <a href="mailto:support@karyasaarthi.com">Email support</a>
          <a href="https://wa.me/918595025753" target="_blank" rel="noopener noreferrer">WhatsApp support</a>
        </div>
        </>}
      </nav>
      <div className="ks-header-actions">
        {children}
        {!calling && <>
        <a className="ks-header-contact" href="mailto:support@karyasaarthi.com" aria-label="Email support" title="Email support"><Mail size={20} /></a>
        <a className="ks-header-contact ks-whatsapp" href="https://wa.me/918595025753" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp support" title="WhatsApp support"><WhatsAppIcon className="h-5 w-5" /></a>
        <Link href="/login" onClick={close} className="ks-header-signin">Sign in to CRM</Link>
        </>}
        <button type="button" className="ks-mobile-menu" aria-expanded={mobile} onClick={event => {
          const nav = event.currentTarget.closest("header")?.querySelector("nav");
          if (calling && !mobile) requestAnimationFrame(() => nav?.querySelector("a")?.focus());
          setMobile(!mobile); setActive(null);
        }}>Menu</button>
      </div>
    </div>
  </header>;
}

