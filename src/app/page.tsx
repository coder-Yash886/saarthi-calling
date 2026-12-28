import type { Metadata } from "next";
import LandingScroll from "@/components/landing/LandingScroll";
import CrmLandingHeader from "@/components/landing/CrmLandingHeader";
import { SessionLink, SessionProvider } from "@/components/landing/SessionLink";
import LandingFooter from "@/components/landing/LandingFooter";
import { Hero, Preview, Sample, Questions, FeatureCard, HowItWorks } from "./saarthi-calling/interactive";
import "@/components/landing/landing.css";
import "./saarthi-calling/calling.css";

export const metadata: Metadata = {
  title: "Saarthi Calling | AI lead calls by Karya Saarthi",
  description: "See a sample lead call, explore the transcript and review the next steps with Saarthi Calling.",
  alternates: { canonical: "/" },
};

const callingLinks = [
  ["Home", "/"],
  ["How It Works", "#how-it-works"],
  ["Features", "#features"],
] as const;

const features = [
  { title: "Call summaries", text: "See the request and the next step.", label: "Priya Shah · Interested", detail: "Requested a quote for a five-page site.", action: "View transcript", extra: "Priya · “Paanch pages chahiye. Can you send a quote?”" },
  { title: "Follow-up reminders", text: "Save the time your lead asked for.", label: "Tomorrow · 5:00 PM", detail: "Call Priya about the website quote.", action: "Set reminder", extra: "Reminder set for tomorrow at 5:00 PM." },
  { title: "Human handover", text: "Send the question to the right teammate.", label: "Pricing question", detail: "Can we include a booking form in the quote?", action: "Assign to Neha", extra: "Assigned to Neha · Sales team" },
];

export default function CallingPage() {
  return <SessionProvider><div className="ks-landing calling" id="top">
    <LandingScroll />
    <a className="sc-skip" href="#content">Skip to content</a>
    <CrmLandingHeader callingLinks={callingLinks}>
      <span className="sc-greeting">best of luck</span>
      <SessionLink className="ks-header-signin" />
    </CrmLandingHeader>
    <main id="content">
      <Hero />
      <Preview />
      <HowItWorks />
      <Sample />
      <section id="features" className="sc-features sc-wrap sc-section">
        <div className="sc-row" data-reveal><h2>After the call</h2><small>Sample data</small></div>
        <div className="sc-feature-grid">
          {features.map((feature, index) => <FeatureCard key={feature.title} {...feature} index={index} />)}
        </div>
      </section>
      <Questions />
    </main>
    <LandingFooter calling />
  </div></SessionProvider>;
}
