"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, RotateCcw, PencilLine, Languages } from "lucide-react";
import { Wave } from "./interactive";

const cards = [
  ["Voice selection", "Choose how your agent greets a new lead."],
  ["Multilingual support", "Switch languages to see Saarthi reply in Priya’s language."],
  ["Custom calling scripts", "Choose a script, then tap any line to make it your own."],
  ["Automatic lead qualification", "See which leads need a quote, a callback or no further calls."],
];
const leads = [
  ["Priya Shah", "PS", "Callback", "I’m in a meeting. Can you call tomorrow at five?", "Call tomorrow at 5 PM"],
  ["Kabir Rao", "KR", "Interested", "We need six accounts. Can you send pricing?", "Send a six-seat quote"],
  ["Amit Verma", "AV", "Do not call", "Please take me off your list.", "Exclude from future calls"],
];
const templates = [
  {title:"Website enquiry", lines:[
    "Hi Priya, I’m calling about your new website. Is now a good time?",
    "What would you like visitors to do on the site?",
    "Can we go over the quote tomorrow at five?",
  ]},
  {title:"Demo follow-up", lines:[
    "Hi Priya, thanks for joining the demo yesterday.",
    "Which part would your team like to try first?",
    "Would a short setup call on Friday help?",
  ]},
];
const stages = ["Opening","Question","Follow-up"];

function ScriptEditor() {
  const reduced = useReducedMotion();
  const [template, choose] = useState(0);
  const [scripts, edit] = useState(()=>templates.map(item=>item.lines));
  const [active, open] = useState<number | null>(null);
  const [draft, write] = useState("");
  const original = templates[template].lines;
  const lines = scripts[template];
  return <div className="cap-document">
    <div className="cap-templates" role="group" aria-label="Script template">
      {templates.map(({title},i)=>
        <button key={title} aria-pressed={template===i} disabled={active!==null} onClick={()=>choose(i)}>
          {template===i && <motion.span className="cap-tab" layoutId="script-template"
            transition={{duration:reduced ? 0 : .24,ease:"easeOut"}}/>}
          {title}
        </button>)}
    </div>
    <motion.div key={template} initial={reduced ? false : {opacity:.6,y:5}} animate={{opacity:1,y:0}}>
      {stages.map((stage,i)=>
        <div key={stage} className="cap-line" data-editing={active===i}>
          <span className="cap-index" aria-hidden="true">{i+1}</span>
          {active===i ? <form onSubmit={event=>{
            event.preventDefault();
            if (!draft.trim()) return;
            edit(scripts.map((set,j)=>j===template ? set.map((line,k)=>k===i ? draft.trim() : line) : set));
            open(null);
          }}>
            <label htmlFor="script-line">{stage}</label>
            <textarea id="script-line" autoFocus rows={3} maxLength={120} value={draft}
              onKeyDown={event=>{if(event.key==="Escape") open(null)}} onChange={event=>write(event.target.value)}/>
            <div className="sc-row">
              <button type="button" onClick={()=>open(null)}>Cancel</button>
              <button disabled={!draft.trim()}><Check size={15}/> Done</button>
            </div>
          </form> :
          <button className="cap-edit" disabled={active!==null} aria-label={"Edit "+stage+": "+lines[i]}
            onClick={()=>{write(lines[i]); open(i)}}>
            <span><b>{stage}</b>{lines[i]}</span><PencilLine size={15}/>
          </button>}
        </div>)}
    </motion.div>
    {lines!==original && active===null && <button className="cap-reset" onClick={()=>edit(scripts.map((set,i)=>i===template ? original : set))}>
      <RotateCcw size={14}/> Reset script</button>}
  </div>;
}

function Example({index}: {index: number}) {
  const [choice, select] = useState(0);
  const reduced = useReducedMotion();
  const reveal = {
    initial: reduced ? false as const : {opacity: .3, y: 5},
    animate: {opacity: 1, y: 0}, transition: {duration: reduced ? 0 : .22},
  };
  if (index === 0) return <>
    <div className="sc-signal cap-voice" data-tone={choice}><Wave/><span className="sc-orbit" aria-hidden="true"/><Wave/></div>
    <div className="cap-choices cap-tones">{["Warm", "Professional", "Casual"].map((tone,i) =>
      <button key={tone} aria-pressed={choice===i} onClick={()=>select(i)}>{tone}</button>)}</div>
    <motion.div key={'tone'+choice} {...reveal} aria-live="polite">
      {["Namaste Priya! Thanks for reaching out.", "Good morning, Priya. I’m calling about your enquiry.", "Hi Priya! Got a minute to chat?"][choice]}
    </motion.div>
  </>;
  if (index === 1) return <>
    <div className="sc-row"><b className="cap-label"><Languages size={17}/>Conversation</b>
      <div className="cap-choices">{["English","हिन्दी"].map((language,i)=>
        <button key={language} aria-pressed={choice===i} onClick={()=>select(i)}>{language}</button>)}</div>
    </div>
    <div aria-live="polite">
      <motion.div className="cap-talk" key={choice} {...reveal} lang={choice ? "hi" : "en"}>
        <div className="cap-bubble cap-reply"><b>Priya</b>{choice ? "मुझे पाँच पेज की वेबसाइट चाहिए।" : "I need a five-page website."}</div>
        <motion.div className="cap-bubble" {...reveal} transition={{duration:reduced ? 0 : .22,delay:reduced ? 0 : .1}}>
          <b>Saarthi AI</b>{choice ? "ज़रूर। क्या मैं आपको कोटेशन भेजूँ?" : "Of course. Can I send you a quote?"}
        </motion.div>
      </motion.div>
    </div>
  </>;
  if (index === 2) return <ScriptEditor/>;
  const [name,,,reply,next] = leads[choice];
  return <>
    <div className="cap-inbox">
      {leads.map(([person,initials,status],i)=>
        <button key={person} aria-pressed={choice===i} onClick={()=>select(i)}>
          <span className="sc-avatar">{initials}</span>{person}
          <span className="cap-disposition">{status}</span>
        </button>)}
    </div>
    <div aria-live="polite">
      <motion.div key={choice} {...reveal} className="cap-followup">
        <div>“{reply}”</div>
        <b>{name.split(" ")[0]} · {next}</b>
      </motion.div>
    </div>
  </>;
}

export default function CallingCapabilities() {
  const reduced = useReducedMotion();
  return <section id="features" className="sc-wrap sc-section sc-features" aria-labelledby="calling-capabilities">
    <h2 id="calling-capabilities" data-reveal>AI calling capabilities</h2>
    <div className="sc-feature-grid sc-capability-grid">
      {cards.map(([title,text],index)=>
        <motion.article key={title} className="sc-panel sc-example sc-capability"
          initial={reduced ? false : {y:18}} whileInView={{y:0}} viewport={{once:true}}
          transition={{duration:reduced ? 0 : .35,delay:reduced ? 0 : index*.05}}
          whileHover={reduced ? undefined : {y:-4,transition:{duration:.2}}}>
          <h3>{title}</h3><p>{text}</p>
          <div className="sc-mini cap-demo"><Example index={index}/></div>
        </motion.article>)}
    </div>
  </section>;
}
