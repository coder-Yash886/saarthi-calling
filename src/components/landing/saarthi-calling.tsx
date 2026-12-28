"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Plus } from "lucide-react";
import "./landing.css";
import CrmLandingHeader from "./CrmLandingHeader";
import LandingScroll from "./LandingScroll";
import LandingTheme from "./LandingTheme";
import LandingServices from "./LandingServices";
import LandingFooter from "./LandingFooter";

export default function GatewayPage() {
  const heroVideo = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = heroVideo.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePlayback = () => {
      if (reducedMotion.matches) video.pause();
      else void video.play().catch(() => { /* Autoplay may be unavailable. */ });
    };
    updatePlayback();
    video.addEventListener("loadedmetadata", updatePlayback);
    reducedMotion.addEventListener("change", updatePlayback);
    return () => {
      video.removeEventListener("loadedmetadata", updatePlayback);
      reducedMotion.removeEventListener("change", updatePlayback);
    };
  }, []);

  return (
    <div className="ks-landing">
      <LandingScroll />
      <CrmLandingHeader />
      <main>
        <section className="ks-landing-hero ks-video-hero">
          <video ref={heroVideo} className="ks-hero-video" muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1}
            src="https://cdn.pixabay.com/video/2026/08/14/370570_large.mp4" />
          <div className="ks-landing-hero-inner">
            <div className="ks-landing-intro">
              <h1>Your Vision.<br />Our Expertise.<br /><em>Your Success.</em></h1>
              <p className="ks-landing-lead">Bring leads, projects, quotes and team activity together in the Karya Saarthi CRM.</p>
              <div className="ks-landing-actions">
                <Link href="/login" className="ks-button ks-button-primary">
                  Sign in to CRM <ArrowRight size={18} />
                </Link>
                <a href="#workspace" className="ks-landing-secondary">Explore services <ChevronRight size={18} /></a>
                <LandingTheme />
              </div>
              <p className="ks-landing-tagline">Your Trusted Work Companion</p>
            </div>

          </div>
        </section>
        <div className="ks-landing-strip" aria-label="Service areas">
          <div className="ks-ribbon-track">
            {[0, 1].map(copy => <div className="ks-ribbon-group" key={copy} aria-hidden={copy === 1}>
              {["Research", "Thesis", "Web apps", "APIs", "SEO", "Robotics", "Models", "AI"].map(item => <span key={item}>{item}</span>)}
            </div>)}
          </div>
        </div>
        <div id="workspace"><LandingServices /></div>
        <section id="resources" className="ks-landing-resources">
          <div className="ks-resource-inner">
            <div><h2>Stuck somewhere?</h2><p>Read the procedure, or raise it with the helpdesk.</p>
              <Link href="/login" className="ks-button ks-button-primary">Sign in to CRM</Link>
            </div>
            <div className="ks-help-accordion">
              {[
                { title: "Documentation and SOPs", text: "Find procedures and workspace guidance.", href: "https://crm.karyasaarthi.com/services" },
                { title: "Helpdesk", text: "Raise and follow up on a support case.", href: "https://crm.karyasaarthi.com/cases" },
                { title: "Marketing portal", text: "Open the marketing workspace.", href: "https://crm.karyasaarthi.com/marketing" },
              ].map(item => <details key={item.href}>
                <summary>{item.title}<Plus size={20} /></summary>
                <div><p>{item.text}</p><Link href={item.href}>Open {item.title} <ArrowRight size={16} /></Link></div>
              </details>)}
            </div>
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
