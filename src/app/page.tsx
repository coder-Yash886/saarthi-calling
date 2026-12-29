import type { Metadata } from "next";
import { origin, title, description } from "@/lib/calling-site";
import { questions } from "./saarthi-calling/questions";
import LandingTheme from "@/components/landing/LandingTheme";
import LandingScroll from "@/components/landing/LandingScroll";
import CrmLandingHeader from "@/components/landing/CrmLandingHeader";
import { SessionLink, SessionProvider } from "@/components/landing/SessionLink";
import LandingFooter from "@/components/landing/LandingFooter";
import { Hero, Preview, Sample, Questions, FeatureCard, HowItWorks } from "./saarthi-calling/interactive";
import CallingCapabilities from "./saarthi-calling/CallingCapabilities";
import "@/components/landing/landing.css";
import "./saarthi-calling/calling.css";

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/" },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": origin + "/#company", name: "Karya Saarthi", url: "https://www.karyasaarthi.com/", logo: origin + "/images/karya-saarthi-logo.png" },
    { "@type": "WebSite", name: "Saarthi Calling", url: origin + "/", publisher: { "@id": origin + "/#company" } },
    { "@type": "WebApplication", name: "Saarthi Calling", url: origin + "/", description,
      applicationCategory: "BusinessApplication", operatingSystem: "Web",
      publisher: { "@id": origin + "/#company" },
      featureList: ["Voice selection", "Multilingual support", "Custom calling scripts", "Automatic lead qualification", "Call summaries", "Follow-up reminders", "Human handover"] },
    { "@type": "FAQPage", mainEntity: questions.map(([name, text]) => ({
      "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text },
    })) },
  ],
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
    <link rel="preload" as="image" href="/videos/calling-poster.jpg" fetchPriority="high" />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(structuredData).replace(/</g, "\\u003c")}} />
    <LandingScroll />
    <a className="sc-skip" href="#content">Skip to content</a>
    <CrmLandingHeader callingLinks={callingLinks}>
      <span className="sc-greeting">best of luck</span>
      <LandingTheme />
      <SessionLink className="ks-header-signin" />
    </CrmLandingHeader>
    <main id="content">
      <Hero />
      <Preview />
      <HowItWorks />
      <CallingCapabilities />
      <Sample />
      <section className="sc-features sc-wrap sc-section">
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
