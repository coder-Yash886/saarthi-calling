import LandingMotion from "./LandingMotion";
import { Plus } from "lucide-react";

const standards = [
  { title: "Clear expectations", text: "Define the requirement and deliverables before work begins." },
  { title: "Original work", text: "Review work for originality and suitability to the brief." },
  { title: "Respect for confidentiality", text: "Handle client materials with care throughout the project." },
  { title: "Accountable delivery", text: "Keep ownership, reviews and milestone updates clear." },
];

function CommitmentMark({ index }: { index: number }) {
  const paths = [
    <g key="a"><path d="M5 7h18v18H5z M9 12h10 M9 17h7 M9 21h10" /><path d="M21 4v6 M18 7h6" /></g>,
    <g key="b"><path d="M5 23l4-10L19 5l6 6-9 9-11 3z M9 13l7 7 M16 8l6 6" /><path d="M19 24h7" /></g>,
    <g key="c"><path d="M15 4l10 4v8c0 5-5 8-10 11C10 24 5 21 5 16V8z M11 15l3 3 6-7" /></g>,
    <g key="d"><path d="M5 24h20 M8 20v-6h4v6 M14 20V9h4v11 M20 20V5h4v15" /></g>,
  ];
  return <svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{paths[index]}</svg>;
}

export default function LandingServices() {
  return <>
    <section className="ks-promise">
      <p className="ks-landing-eyebrow">Our promise</p>
      <h2>Turning Requirements into<br /><em>Meaningful Outcomes.</em></h2>
      <p>Clear expectations, thoughtful execution and accountable delivery at every stage.</p>
    </section>
    <section className="ks-landing-section ks-standards">
      <p className="ks-landing-eyebrow">Our commitment</p>
      <h2>Our quality standards</h2>
      <p className="ks-section-lead">The principles that guide our team from the first brief to the final review.</p>
      <div className="ks-commitment-grid">{standards.map(({title,text},i) =>
        <LandingMotion key={title}><article className="ks-commitment-card">
          <div><span><CommitmentMark index={i} /></span><small>0{i+1}</small></div>
          <h3>{title}</h3><p>{text}</p>
        </article></LandingMotion>
      )}</div>
      <details className="ks-software-details">
        <summary><span>Software delivery standards</span><Plus size={20} /></summary>
        <div className="ks-software-content">
          <p>Review each stage against the agreed requirements before closing a software milestone.</p>
          <ul><li><strong>Scope</strong> — Confirm features and acceptance criteria.</li>
            <li><strong>Implementation</strong> — Review changes and maintainable code.</li>
            <li><strong>Testing</strong> — Check expected behavior and resolve defects.</li>
            <li><strong>Handover</strong> — Provide relevant setup and delivery documentation.</li></ul>
        </div>
      </details>
    </section>
  </>;
}

