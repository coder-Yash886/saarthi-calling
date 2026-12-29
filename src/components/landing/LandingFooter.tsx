import Image from "next/image";
import { KARYA_SAARTHI_URL, SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_HREF } from "@/lib/site";
import { SessionLink } from "./SessionLink";
import Link from "next/link";
import { ArrowUpRight, Mail, Phone } from "lucide-react";

const groups = [
  { title: "Workspace", links: [["Dashboard", "/dashboard"], ["Leads", "https://crm.karyasaarthi.com/leads"], ["Projects", "https://crm.karyasaarthi.com/projects"], ["Tasks", "https://crm.karyasaarthi.com/tasks"], ["Reports", "https://crm.karyasaarthi.com/reports"]] },
  { title: "Resources", links: [["Documentation and SOPs", "https://crm.karyasaarthi.com/services"], ["Integrations", "https://crm.karyasaarthi.com/integrations"], ["Release notes", "https://crm.karyasaarthi.com/activity-logs"], ["Helpdesk", "https://crm.karyasaarthi.com/cases"], ["Marketing portal", "https://crm.karyasaarthi.com/marketing"]] },
  { title: "Administration", links: [["Settings", "https://crm.karyasaarthi.com/settings"], ["Roles", "https://crm.karyasaarthi.com/roles"], ["Activity logs", "https://crm.karyasaarthi.com/activity-logs"], ["Team", "https://crm.karyasaarthi.com/team"]] },
];

function CallingFooter() {
  return <footer className="sc-footer" aria-label="Saarthi Calling">
    <div className="sc-wrap">
      <div className="sc-footer-main">
        <div data-reveal>
          <Link href="/" className="sc-footer-brand">
            <Image src="/images/karya-saarthi-logo.png" alt="" width={46} height={46} unoptimized/>
            <span>Saarthi Calling<small>By Karya Saarthi</small></span>
          </Link>
          <p>Lead calls, notes and follow-ups in one place.</p>
        </div>
        <nav aria-label="Explore Saarthi Calling" data-reveal="1">
          <h2>Explore</h2>
          <a href="#how-it-works">How it works</a>
          <a href="#sample">Sample call</a>
          <a href="#features">Features</a>
        </nav>
        <nav aria-label="Resources" data-reveal="2">
          <h2>Resources</h2>
          <SessionLink />
          <a href="#faq">FAQs</a>
          <a href={KARYA_SAARTHI_URL}>Karya Saarthi <ArrowUpRight size={14}/></a>
        </nav>
        <div className="sc-contact" data-reveal="3">
          <h2>Get in touch</h2>
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          <a href={SUPPORT_PHONE_HREF}>{SUPPORT_PHONE}</a>
          <Link href="/contact">Contact us</Link>
        </div>
      </div>
      <div className="sc-legal">
        <span>© 2026 Karyanex Private Limited</span>
        <Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/terms#consent">Calling consent</Link>
        <a href="#top">Back to top ↑</a>
      </div>
    </div>
  </footer>;
}

export default function LandingFooter({ calling = false }: { calling?: boolean }) {
  if (calling) return <CallingFooter />;
  return (
    <footer className="ks-light-footer">
      <div className="ks-light-footer-inner">
        <div className="ks-footer-brand">
          <Link href="/" className="ks-gateway-brand">
            <Image unoptimized src="/images/karya-saarthi-logo.png" alt="" width={56} height={56} />
            <span><strong>KARYA SAARTHI</strong><small>Your Trusted Work Companion</small></span>
          </Link>
          <p>Connected tools for the Karya Saarthi team.</p>
          <a href="mailto:support@karyasaarthi.com"><Mail size={16} /> support@karyasaarthi.com</a>
          <a href="tel:+918595025753"><Phone size={16} /> +91 85950 25753</a>
        </div>
        {groups.map(group => (
          <nav key={group.title} aria-label={group.title}>
            <h2>{group.title}</h2>
            {group.links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
          </nav>
        ))}
      </div>
      <div className="ks-footer-bottom">
        <span>© 2026 Karyanex Private Limited · Karya Saarthi</span>
        <div><a href="https://karyasaarthi.com">Company website <ArrowUpRight size={15} /></a>
          <a href="https://wa.me/918595025753">WhatsApp <ArrowUpRight size={15} /></a></div>
      </div>
    </footer>
  );
}

