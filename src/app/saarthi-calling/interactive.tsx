"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { animate, AnimatePresence, motion, useInView } from "framer-motion";
import { ArrowRight, ArrowUpRight, Plus, Headphones, Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { SessionLink } from "@/components/landing/SessionLink";
import LandingTheme from "@/components/landing/LandingTheme";
import { questions } from "./questions";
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
    const el = video.current;
    if (!el) return;
    if (paused || reduced) {
      el.pause();
      return;
    }
    let visible = false;
    const syncPlayback = () => {
      if (!visible || document.hidden) {
        el.pause();
        return;
      }
      if (document.readyState !== "complete") return;
      if (!el.hasAttribute("src")) el.src = "https://cdn.pixabay.com/video/2026/08/14/370570_large.mp4";
      void el.play().catch(err => {
        if (err.name !== "AbortError") setPaused(true);
      });
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(el);
    window.addEventListener("load",syncPlayback);
    document.addEventListener("visibilitychange",syncPlayback);
    return () => {
      observer.disconnect();
      window.removeEventListener("load",syncPlayback);
      document.removeEventListener("visibilitychange",syncPlayback);
      el.pause();
    };
  }, [paused, reduced]);

  return <section className="sc-hero">
    <video ref={video} preload="none" muted loop playsInline aria-hidden="true"
      poster="/videos/calling-poster.jpg"/>
    <div className="sc-wrap">
      <motion.h1 {...rise(.07)} initial={reduced ? false : {y:14}}>Your leads get a call.<br/><span>Your team gets time.</span></motion.h1>
      <motion.p {...rise(.14)}>Saarthi Calling phones your leads, answers basic questions and shows you who is interested.</motion.p>
      <motion.div className="sc-actions" {...rise(.21)}>
        <SessionLink className="ks-button ks-button-primary"><ArrowRight size={19}/></SessionLink>
        <a href="#sample" className="ks-button sc-outline"><Headphones size={19}/> Hear a sample call</a>
        <LandingTheme />
      </motion.div>
    </div>
    {!reduced && <button className="sc-pause" aria-label={paused ? "Play background video" : "Pause background video"}
      onClick={() => setPaused(!paused)}>
      {paused ? <Play size={17}/> : <Pause size={17}/>}
    </button>}
  </section>;
}

export function Wave() {
  const reduced = useReducedMotion();
  return <span className="sc-wave" aria-hidden="true">
    {Array.from({length: 48}, (_, i) => <motion.i key={i} style={{animationDelay: `-${i * .045}s`, height: 5 + Math.round(Math.abs(Math.sin(i*.32)*Math.cos(i*1.7))*30)}}
      animate={reduced ? {} : {scaleY: [.4,1,.65,1]}} transition={{duration:.38,delay:i*.006,ease:"easeOut"}}/>)}
  </span>;
}

const ease = "easeOut" as const;

function OutcomeChart() {
  const reduced = useReducedMotion();
  const meter = useRef<HTMLDivElement>(null);
  const visible = useInView(meter, {once:true, amount:.35});
  const [counted, setCounted] = useState(total);
  const [selected, setSelected] = useState<number | null>(null);
  useEffect(() => {
    if (!visible || reduced) return;
    const animation = animate(0, total, {
      duration:.9, ease:"easeInOut", onUpdate:value=>setCounted(Math.round(value)),
    });
    return () => animation.stop();
  }, [visible,reduced]);
  const active = selected === null ? null : outcomes[selected];
  return <div className="sc-outcomes" data-reveal="2" ref={meter}>
    <h3>Call outcomes</h3>
    <div className="sc-meter">
      <svg viewBox="0 0 200 106" aria-hidden="true">
        {outcomes.map(({color,count},i) => {
          const start = outcomes.slice(0,i).reduce((sum,item)=>sum+item.count,0) / total;
          const angle = (start + count/total - .014) * Math.PI;
          return <motion.path key={color} d={`M ${100-88*Math.cos(start*Math.PI)} ${98-88*Math.sin(start*Math.PI)} A88 88 0 0 1 ${100-88*Math.cos(angle)} ${98-88*Math.sin(angle)}`}
            stroke={color} fill="none"
            initial={false}
            animate={{pathLength:visible || reduced ? 1 : 0, strokeWidth:selected===i ? 18 : 14,
              opacity:active && selected!==i ? .28 : 1}}
            transition={reduced ? {duration:0} : {duration:.18,pathLength:{duration:.9*count/total,delay:.9*start,ease:"linear"}}}/>;
        })}
      </svg>
      <div aria-live="polite"><motion.strong key={selected ?? "all"} initial={reduced ? false : {scale:.92}}
        animate={{scale:1}} aria-label={active ? undefined : String(total)}>
        {active ? Math.round(active.count/total*100)+"%" : reduced ? total : counted}
      </motion.strong>{active ? active.count+" of "+total : "calls"}</div>
    </div>
    <div>{outcomes.map(({label,count,color},i)=><motion.button className="sc-row" key={label}
      aria-pressed={selected===i} onClick={()=>setSelected(selected===i ? null : i)}
      initial={false} animate={{x:visible || reduced ? 0 : 8}}
      transition={{duration:reduced ? 0 : .26,delay:reduced ? 0 : i*.1}}>
      <i style={{background:color}}/>{label}<b>{count}</b>
    </motion.button>)}</div>
  </div>;
}

function LivePreview({call}: {call: typeof queue[number]}) {
  const reduced = useReducedMotion();
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced || paused || !panel.current) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      if (entry.isIntersecting) timer = window.setInterval(()=>setElapsed(t=>t+1),1000);
    });
    observer.observe(panel.current);
    return () => { observer.disconnect(); window.clearInterval(timer); };
  }, [paused,reduced]);
  const [minutes,seconds] = call.time.split(":").map(Number);
  const totalSeconds = minutes*60 + seconds + elapsed;
  const speaker = Math.floor(elapsed/4)%2;
  return <div ref={panel} data-speaker={speaker} data-paused={paused} className="sc-live-preview">
    <div className="sc-row">
      <h3><span className="sc-live">Live call</span> · {call.name}</h3>
      <time>{[Math.floor(totalSeconds/60),totalSeconds%60].map(n=>String(n).padStart(2,"0")).join(":")}</time>
      {!reduced && <button aria-label={paused ? "Resume call animation" : "Pause call animation"} onClick={()=>setPaused(!paused)}>
        {paused ? <Play size={15}/> : <Pause size={15}/>}
      </button>}
    </div>
    <div className="sc-signal"><Wave/><span className="sc-orbit" aria-hidden="true"/><Wave/></div>
    <div className="sc-script">
      {call.transcript.map((text,i)=><p key={text} data-speaking={!reduced && speaker===i}>
        <b>{i ? call.name.split(" ")[0] : "Saarthi AI"}</b>{text}
      </p>)}
    </div>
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
          <motion.span className="sc-avatar" initial={false}
            animate={{scale:selected===i ? 1.06 : 1}}
            transition={{duration:reduced ? 0 : .22}}>
            {name.split(" ").map(part=>part[0]).join("")}
          </motion.span>
          <strong>{name}</strong>
          <motion.span key={selected===i ? "active" : "waiting"} className={selected===i ? "sc-live" : ""}
            initial={reduced ? false : {opacity:.35,y:4}} animate={{opacity:1,y:0}}
            transition={{duration:reduced ? 0 : .2}}>
            {selected===i ? "Live" : "Queued"}
          </motion.span>
        </button>)}
      </div>
      <div className="sc-current" data-reveal="1" id="preview-call">
        <LivePreview key={call.name} call={call}/>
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

    const panel = outer.querySelector<HTMLElement>(".sc-how");
    const header = document.querySelector("header");
    if (!panel) return;
    let lastZone = -1;
    let frame = 0;
    let start = 0;
    let span = 1;
    // Use the panel's natural travel. Only measure sizes when layout changes.
    const measure = () => {
      const inset = header?.offsetHeight ?? 84;
      const available = document.documentElement.clientHeight - inset;
      const height = panel.offsetHeight;
      start = inset + Math.max(0, (available - height) / 2);
      span = Math.min(240, height * .42);
      outer.style.setProperty("--pin", start + "px");
      schedule();
    };
    const update = () => {
      frame = 0;
      const progress = (start - outer.getBoundingClientRect().top) / span;
      const zone = progress < .24 ? 0 : progress < .74 ? 1 : 2;
      if (lastZone !== zone) {
        lastZone = zone;
        setStep(zone);
      }
    };
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    if (header) observer.observe(header);
    window.addEventListener("resize", measure);
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener("scroll", schedule, {passive:true});
        schedule();
      } else window.removeEventListener("scroll", schedule);
    }, {rootMargin:"120px"});
    visibility.observe(outer);
    measure();
    return () => {
      observer.disconnect();
      visibility.disconnect();
      window.removeEventListener("resize", measure);
      outer.style.removeProperty("--pin");
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll",schedule);
    };
  }, [reduced]);

  return <section className="sc-track" ref={track} id="how-it-works" aria-labelledby="workflow-title">
    <div className="sc-wrap sc-section sc-how">
    <h2 id="workflow-title">How it works</h2>
    <div className="sc-how-body">
    <div className="sc-step-list">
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
          <motion.div key={step} initial={reduced ? false : {opacity:.6,y:4}}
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
  const card = useRef<HTMLElement>(null);
  const inView = useInView(card, {amount:.3});
  return <motion.article ref={card} data-playing={inView && !reduced} className="sc-example sc-panel sc-after" {...reveal}
    whileHover={reduced ? undefined : {y:-4,transition:{duration:.2,ease}}}>
    <h3>{title}</h3>
    <p>{text}</p>
    <div className="sc-mini" key={open ? "expanded" : "collapsed"}>
      {index===0 && <Wave/>}
      {index===1 && <div className="sc-ticks" aria-hidden="true">
        {Array.from({length:33},(_,i)=><i key={i} style={{animationDelay:i*.026+"s"}}/>)}<span>5 PM</span>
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
