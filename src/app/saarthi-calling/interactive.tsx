"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Plus, Headphones, Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { SessionLink } from "@/components/landing/SessionLink";
import LandingTheme from "@/components/landing/LandingTheme";
import { SUPPORT_EMAIL } from "@/lib/site";

const motionPreference = "(prefers-reduced-motion: reduce)";
function subscribeMotion(update: () => void) {
  const media = window.matchMedia(motionPreference);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

// Match the server during hydration, then follow changes to the device setting.
function useReducedMotion() {
  return useSyncExternalStore(subscribeMotion,
    () => window.matchMedia(motionPreference).matches, () => false);
}

const lines = [
  "Namaste Priya! I’m Saarthi, an AI assistant. Is now a good time to talk about your website?",
  "Haan, boliye. Paanch pages chahiye. Can you send a quote?",
  "Of course. Shall I ask our team to call you with the details?",
  "Ji, kal shaam five baje call karna.",
  "Thanks, Priya. I’ll ask the team to call tomorrow at five.",
];
const queue = [
  {name: "Priya Shah", time: "00:24", transcript: lines.slice(0,2)},
  {name: "Amit Verma", time: "00:16", transcript: ["Amit, I’m Saarthi, an AI assistant. Is this a good time to discuss your enquiry?", "I’m in a meeting. Can you call at four?"]},
  {name: "Riya Patel", time: "00:38", transcript: ["Hi Riya, this is Saarthi, an AI assistant. What would you like to see in the demo?", "Can you show me how to track callbacks?"]},
  {name: "Kabir Rao", time: "00:31", transcript: ["Hello Kabir, I’m Saarthi, an AI assistant. How many people will use the account?", "Six of us. Could you send the team pricing?"]},
];
const outcomes = [
  {label: "Interested", count:10, color:"#3678ee"},
  {label: "Call back", count:6, color:"#78b1fc"},
  {label: "No answer", count:4, color:"#c4dfff"},
];
const total = outcomes.reduce((sum,item) => sum + item.count, 0);

const questions = [
  ["Can I try a call without contacting anyone?", "Yes. Pick a name in the sample queue to see a transcript, or use Listen to call to hear Priya’s example in your browser. Neither action dials a phone number."],
  ["Does Saarthi speak Hindi and English?", "The sample conversation mixes Hindi and English. Its pronunciation depends on your browser’s available voices. Contact us to confirm which languages are available for live calls."],
  ["How do I add leads for a call?", "Start with the lead’s name, phone number and reason for calling in your CRM. The sample queue here uses fictional contacts, so you can explore it without uploading a list."],
  ["How do I handle consent and Do Not Disturb?", "Only include people who agreed to receive calls. Check their Do Not Disturb preferences and remove anyone who opts out. This preview doesn’t check consent or screen numbers."],
  ["What if Saarthi can’t answer a question?", "In the sample, Saarthi asks when a teammate can call back. Your team gets the customer’s question and preferred time so a person can follow up."],
];

function useRise() {
  const reduced = useReducedMotion();
  return (delay = 0) => ({
    initial: reduced ? false as const : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduced ? 0 : 0.35, delay: reduced ? 0 : delay, ease: "easeOut" as const },
  });
}

export function Hero() {
  const rise = useRise();
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) video.current?.pause();
  }, [reduced]);

  return <section className="sc-hero">
    <video ref={video} autoPlay={!reduced} muted loop playsInline aria-hidden="true"
      onPause={() => setPaused(true)} onPlay={() => setPaused(false)}
      poster="/videos/calling-poster.jpg" src="https://cdn.pixabay.com/video/2026/08/14/370570_large.mp4"/>
    <div className="sc-wrap">
      <motion.h1 {...rise(.07)}>Your leads get a call.<br/><span>Your team gets time.</span></motion.h1>
      <motion.p {...rise(.14)}>Saarthi Calling phones your leads, answers basic questions and shows you who is interested.</motion.p>
      <motion.div className="sc-actions" {...rise(.21)}>
        <SessionLink className="ks-button ks-button-primary"><ArrowRight size={19}/></SessionLink>
        <a href="#sample" className="ks-button sc-outline"><Headphones size={19}/> Hear a sample call</a>
        <LandingTheme />
      </motion.div>
    </div>
    {!reduced && <button className="sc-pause" aria-label={paused ? "Play background video" : "Pause background video"}
      onClick={() => paused ? void video.current?.play().catch(() => setPaused(true)) : video.current?.pause()}>
      {paused ? <Play size={17}/> : <Pause size={17}/>}
    </button>}
  </section>;
}

function Wave() {
  const reduced = useReducedMotion();
  return <span className="sc-wave" aria-hidden="true">
    {Array.from({length: 48}, (_, i) => <motion.i key={i} style={{height: 5 + Math.round(Math.abs(Math.sin(i*.32)*Math.cos(i*1.7))*30)}}
      animate={reduced ? {} : {scaleY: [.4,1,.65,1]}} transition={{duration:.38,delay:i*.006,ease:"easeOut"}}/>)}
  </span>;
}

const ease = "easeOut" as const;

function OutcomeChart() {
  const reduced = useReducedMotion();
  return <div className="sc-outcomes" data-reveal="2">
    <h3>Call outcomes</h3>
    <div className="sc-meter">
      <svg viewBox="0 0 200 106" aria-hidden="true">
        {outcomes.map(({color,count},i) => {
          const start = outcomes.slice(0,i).reduce((sum,item)=>sum+item.count,0) / total;
          const angle = (start + count/total - .014) * Math.PI;
          return <motion.path key={color} d={`M ${100-88*Math.cos(start*Math.PI)} ${98-88*Math.sin(start*Math.PI)} A88 88 0 0 1 ${100-88*Math.cos(angle)} ${98-88*Math.sin(angle)}`}
            stroke={color} strokeWidth="14" fill="none"
            initial={reduced ? false : {pathLength:0}} whileInView={{pathLength:1}} viewport={{once:true}}
            transition={{duration:reduced ? 0 : .38,delay:reduced ? 0 : i*.065,ease}}/>;
        })}
      </svg>
      <div><strong>{total}</strong>calls</div>
    </div>
    <div>{outcomes.map(({label,count,color})=><div className="sc-row" key={label}>
      <i style={{background:color}}/>{label}<b>{count}</b>
    </div>)}</div>
  </div>;
}

export function Preview() {
  const rise = useRise();
  const reduced = useReducedMotion();
  const [selected,setSelected] = useState(0);
  const call = queue[selected];
  return <motion.section className="sc-preview sc-wrap sc-panel" {...rise(.18)} aria-label="Calling dashboard preview">
    <div className="sc-row sc-bar"><h2>Calling workspace</h2><small>Sample data</small></div>
    <div className="sc-grid">
      <div className="sc-queue" data-reveal>
        <h3>Call queue</h3>
        {queue.map(({name},i) => <button key={name} className="sc-row" aria-pressed={selected===i}
          aria-controls="preview-call" onClick={()=>setSelected(i)}>
          {selected===i && <motion.span layoutId="queue-selection" className="sc-selection"
            transition={{duration:reduced ? 0 : .25,ease}}/>}
          <span className="sc-avatar">{name.split(" ").map(part=>part[0]).join("")}</span>
          <strong>{name}</strong>{i === selected ? <span className="sc-live">Live</span> : <span>Queued</span>}
        </button>)}
      </div>
      <div className="sc-current" data-reveal="1" id="preview-call" aria-live="polite" aria-atomic="true">
        <div className="sc-row"><h3><span className="sc-live">Live call</span> · {call.name}</h3><time>{call.time}</time></div>
        <div className="sc-signal" key={call.name}>
          <Wave/><span className="sc-orbit" aria-hidden="true"/><Wave/>
        </div>
        <div className="sc-script">
          {call.transcript.map((text,i) => <motion.p key={text} {...rise(i*.06)}><b key="speaker">{i ? call.name.split(" ")[0] : "Saarthi AI"}</b>{text}</motion.p>)}
        </div>
      </div>
      <OutcomeChart/>
    </div>
  </motion.section>;
}

function useReveal(index: number) {
  const reduced = useReducedMotion();
  return {
    initial: reduced ? false as const : {y:22},
    whileInView: {y:0},
    viewport: {once:true,amount:.2},
    transition: {duration:reduced ? 0 : .34,delay:reduced ? 0 : index*.055,ease}
  };
}

const steps = [
  {title:"Add leads", text:"Choose who to call and why.", heading:"Selected lead", rows:[["Request","Website quote"],["Source","Enquiry form"]]},
  {title:"Set the call goal", text:"Give Saarthi one question to ask.", heading:"Call brief", rows:[["Goal","Arrange a callback"],["Ask","When can we call you about the quote?"]]},
  {title:"Review results", text:"See the answer and the next step.", heading:"Call summary", rows:[["Outcome","Interested"],["Call back","Tomorrow at 5 PM"]]},
];

export function HowItWorks() {
  const [step, setStep] = useState(0);
  const reduced = useReducedMotion();
  const current = steps[step];
  const track = useRef<HTMLElement>(null);

  useEffect(() => {
    const outer = track.current;
    if (reduced || !outer) return;

    // Only switch when crossing a boundary, so manual step selection stays usable.
    let lastZone = -1;
    let frame = 0;
    function update() {
      frame = 0;
      if (!outer) return;
      // Advance within the section’s own height, without reserving extra scroll space.
      const { top, height } = outer.getBoundingClientRect();
      const headerHeight = document.querySelector("header")?.offsetHeight ?? 84;
      const start = window.innerHeight - 40;
      const end = Math.max(headerHeight + 40, window.innerHeight - height * 0.55);
      const progress = (start - top) / Math.max(80, start - end);
      const zone = Math.max(0, Math.min(steps.length - 1, Math.floor(progress * steps.length)));
      if (lastZone !== zone) {
        lastZone = zone;
        setStep(zone);
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(outer);
    window.addEventListener("scroll", schedule, {passive:true});
    schedule();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll",schedule);
    };
  }, [reduced]);

  return <section className="sc-track" ref={track} id="how-it-works" aria-labelledby="workflow-title">
    <div className="sc-wrap sc-section sc-how">
    <div>
      <h2 id="workflow-title">How it works</h2>
      <ol className="sc-steps">
        {steps.map(({title,text},i) => <li key={title}>
          <button aria-pressed={step===i} aria-controls="step-example" onClick={()=>setStep(i)}>
            {step===i && <motion.span className="sc-step-bg" layoutId="active-step"
              transition={{duration:reduced ? 0 : .26,ease}}/>}
            <span className="sc-number">0{i+1}</span>
            <span><strong>{title}</strong>{text}</span>
            <ArrowRight size={18} aria-hidden="true"/>
          </button>
        </li>)}
      </ol>
    </div>
    <div className="sc-stage">
      <div className="sc-panel sc-record">
        <div id="step-example" aria-live="polite" aria-atomic="true">
          <motion.div key={step} initial={reduced ? false : {opacity:0,y:6}}
            animate={{opacity:1,y:0}} transition={{duration:reduced ? 0 : .23,ease}}>
            <div className="sc-row"><h3>{current.heading}</h3><small>Sample data</small></div>
            <div className="sc-person"><span className="sc-avatar">PS</span>Priya Shah</div>
            <dl>{current.rows.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
          </motion.div>
        </div>
        <div className="sc-row sc-next">
          <span aria-hidden="true">{steps.map(({title},i)=><i key={title} data-active={i===step}/>)}</span>
          <button onClick={()=>setStep((step+1)%steps.length)}>
            {step===2 ? "Start again" : "Next step"} {step===2 ? <RotateCcw size={16}/> : <ArrowRight size={16}/>}
          </button>
        </div>
      </div>
    </div>
    </div>
  </section>;
}

type Feature = {
  index:number; title:string; text:string; label:string; detail:string; action:string; extra:string;
};

export function FeatureCard({index,title,text,label,detail,action,extra}:Feature) {
  const reveal = useReveal(index);
  const reduced = useReducedMotion();
  const [open,setOpen] = useState(false);
  return <motion.article className="sc-example sc-panel" {...reveal}
    whileHover={reduced ? undefined : {y:-4,transition:{duration:.2,ease}}}>
    <h3>{title}</h3>
    <p>{text}</p>
    <div className="sc-mini">
      {index===0 && <Wave/>}
      {index===1 && <div className="sc-ticks" aria-hidden="true">
        {Array.from({length:33},(_,i)=><i key={i}/>)}<span>5 PM</span>
      </div>}
      {index===2 && <div className="sc-transfer" aria-hidden="true">
        <span className="sc-avatar">AI</span><span/><ArrowRight size={16}/><span className="sc-avatar">NS</span>
      </div>}
      <strong>{label}</strong><p>{detail}</p>
    </div>
    <button aria-expanded={open} aria-controls={`example-${index}`} onClick={()=>setOpen(!open)}>
      {open ? (index===0 ? "Hide transcript" : "Undo") : action}
      <ArrowUpRight size={17}/>
    </button>
    <AnimatePresence initial={false}>
      {open && <motion.div id={`example-${index}`} initial={{height:0,opacity:0}} animate={{height:"auto",opacity:1}}
        exit={{height:0,opacity:0}} transition={{duration:reduced ? 0 : .22,ease}}>
        <p>{extra}</p>
      </motion.div>}
    </AnimatePresence>
  </motion.article>;
}

export function Sample() {
  const [count,setCount] = useState(1);
  const [reading,setReading] = useState(false);
  const [error,setError] = useState(false);
  const rise = useRise();
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(() => () => {
    if (utterance.current) {
      utterance.current = null;
      window.speechSynthesis.cancel();
    }
  }, []);
  function stop() {
    utterance.current = null;
    window.speechSynthesis?.cancel();
    setReading(false);
  }
  function read(index: number) {
    if (!window.speechSynthesis) return setError(true);
    setError(false);
    setReading(true);
    setCount(index+1);
    const speech = new SpeechSynthesisUtterance(lines[index]);
    speech.lang = "en-IN";
    speech.pitch = index % 2 ? 1.15 : .95;
    utterance.current = speech;
    speech.onend = () => {
      if (utterance.current !== speech) return;
      if (index+1 < lines.length) read(index+1);
      else stop();
    };
    speech.onerror = () => {
      if (utterance.current !== speech) return;
      stop();
      setError(true);
    };
    window.speechSynthesis.speak(speech);
  }
  const done = count === lines.length;
  return <section id="sample" className="sc-band sc-section" tabIndex={-1}>
    <div className="sc-wrap sc-pair">
      <div data-reveal><p className="sc-kicker">Sample call</p><h2>Priya asks for a quote</h2>
        <p>Listen with your browser’s voice or read along.</p>
        <button className="ks-button sc-primary" onClick={()=>reading ? stop() : read(0)}>
          {reading ? <Pause size={18}/> : <Volume2 size={18}/>}{reading ? "Stop playback" : "Listen to call"}
        </button>
        {error && <p role="status">Voice playback is unavailable here. Use Next reply to read the call.</p>}
      </div>
      <div className="sc-panel sc-chat" data-reveal="2">
        <div className="sc-row"><strong>Saarthi &amp; Priya</strong><Wave key={count}/></div>
        <div role="log" aria-label="Sample call transcript" aria-live="polite">
          {lines.slice(0,count).map((text,i)=><motion.p {...rise()} key={text}><b key="speaker">{i%2 ? "Priya" : "Saarthi AI"}</b>{text}</motion.p>)}
        </div>
        <button className="ks-button" onClick={()=>{if(reading)stop();setCount(done ? 1 : count+1);}}>
          {done ? "Replay call" : "Next reply"}{done ? <RotateCcw size={17}/> : <ArrowRight size={17}/>}
        </button>
      </div>
    </div>
  </section>;
}

export function Questions() {
  const [open, setOpen] = useState<number | null>(0);
  const reduced = useReducedMotion();
  const transition = {duration:reduced ? 0 : .24,ease};
  return <section className="sc-band sc-section" id="faq" aria-labelledby="faq-title">
    <div className="sc-wrap sc-faq">
      <div data-reveal>
        <h2 id="faq-title">Frequently asked questions</h2>
        <a href={`mailto:${SUPPORT_EMAIL}`}>Ask the Saarthi team <ArrowUpRight size={17}/></a>
      </div>
      <div className="sc-answers">{questions.map(([title,answer],i)=>{
        const expanded = open===i;
        return <div key={title} data-reveal={i} className="sc-question" data-open={expanded}>
          <h3><button aria-expanded={expanded} aria-controls={`answer-${i}`} onClick={()=>setOpen(expanded ? null : i)}>
            {title}
            <motion.span aria-hidden="true" animate={{rotate:expanded ? 45 : 0}} initial={false} transition={transition}>
              <Plus size={18}/>
            </motion.span>
          </button></h3>
          <motion.div id={`answer-${i}`} aria-hidden={!expanded} initial={false}
            animate={{height:expanded ? "auto" : 0,opacity:expanded ? 1 : 0}} transition={transition}>
            <p>{answer}</p>
          </motion.div>
        </div>;
      })}</div>
    </div>
  </section>;
}
