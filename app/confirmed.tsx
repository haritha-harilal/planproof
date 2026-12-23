import {useState,useRef,useEffect} from "react";
import {Calendar,CalendarPlus,Clock3,MapPin,Bell,Check,Copy,ChevronDown,Globe,Download,ExternalLink} from "lucide-react";
import {clock,ics,links,minutes,schedule} from "../lib/calendar";

type Details=Partial<Record<"Event"|"Time"|"Date"|"Location"|"Requirement"|"Duration",string>>;
const presets=[15,30,45,60,90,120];
export default function Confirmed({fields,manual=[],back,reset}:{fields:Details;manual?:string[];back:()=>void;reset:()=>void}){
  const known=minutes(fields.Duration);
  const [date,setDate]=useState(/^\d{4}-\d{2}-\d{2}$/.test(fields.Date||"")?fields.Date!:"");
  const [time,setTime]=useState(clock(fields.Time));
  const [zone,setZone]=useState("");
  const [preset,setPreset]=useState(!known?"60":presets.includes(known)?String(known):"custom");
  const [custom,setCustom]=useState(String(known||60));
  const [open,setOpen]=useState(false);
  const [message,setMessage]=useState("");
  const [uid]=useState(()=>crypto.randomUUID());
  const [now]=useState(()=>Date.now());
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus()},[]);
  const duration=Number(preset==="custom"?custom:preset);
  const times=schedule(date,time,zone,duration);
  const title=fields.Event||"Event";
  const entry=times&&{...times,title,location:fields.Location||"",note:fields.Requirement||""};
  const urls=entry&&links(entry);
  const show=(d:Date)=>d.toLocaleString("en-US",{timeZone:zone,dateStyle:"medium",timeStyle:"short"});
  const summary=[title,times?show(times.start)+" – "+show(times.end)+" ("+zone+")":[date||fields.Date,time||fields.Time,zone].filter(Boolean).join(" "),duration+" minutes",fields.Location,fields.Requirement].filter(Boolean).join("\n");
  const chosen=(field:string)=>manual.includes(field)&&<small>Chosen by you</small>;
  const zones=Array.from(new Set([Intl.DateTimeFormat().resolvedOptions().timeZone,"UTC","Asia/Kolkata",...Intl.supportedValuesOf("timeZone")]));
  function download(){
    if(!entry)return;
    try{
      const a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob([ics(entry,uid)],{type:"text/calendar;charset=utf-8"}));
      a.download="PlanProof.ics"; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),30000);setOpen(false);
    }catch{setMessage("Download failed. Copy your summary instead.");}
  }
  return <div className="confirmed" onChange={()=>{setOpen(false);setMessage("")}} onKeyDown={e=>{if(e.key==="Escape")setOpen(false)}}>
    <div className="steps"><span><b>✓</b> Input</span><i/><span><b>✓</b> Review</span><i/><span aria-current="step"><b>3</b> Confirm</span></div>
    <h1 ref={heading} tabIndex={-1}><Check/>Plan confirmed</h1>
    <section className="panel result">
      <h2><Calendar/>{title}</h2>
      <label><Calendar/>Date<div>{fields.Date && <span>{fields.Date} {chosen("Date")}</span>}<input aria-label="Exact date" type="date" value={date} onChange={e=>setDate(e.target.value)}/></div></label>
      <label><Clock3/>Start time<div>{fields.Time&&!clock(fields.Time)&&fields.Time}<input aria-label="Start time" type="time" value={time} onChange={e=>setTime(e.target.value)}/>{chosen("Time")}</div></label>
      <label><Globe/>Time zone<select aria-label="Time zone" value={zone} onChange={e=>setZone(e.target.value)}><option value="">Select time zone</option>{zones.map(z=><option key={z}>{z}</option>)}</select></label>
      <div className="detail"><Clock3/>Duration<div>
        <select aria-label="Duration" value={preset} onChange={e=>setPreset(e.target.value)}>
          {presets.map(n=><option key={n} value={n}>{n===60?"1 hour":n+" min"}</option>)}<option value="custom">Custom</option>
        </select>
        {preset==="custom"&&<label>Minutes<input aria-label="Minutes" type="number" min="1" value={custom} onChange={e=>setCustom(e.target.value)}/></label>}
        {!known&&preset==="60"&&<small>{fields.Duration?"Check "+fields.Duration+" · ":""}Editable default</small>}
        {times&&<p>Ends at {show(times.end)}</p>}
      </div></div>
      <div className="detail"><MapPin/>Location<div>{fields.Location||"Not specified"} {chosen("Location")}</div></div>
      <div className="detail"><Bell/>Reminder<div>{fields.Requirement||"None"} {chosen("Requirement")}</div></div>
      {!times&&<p role="status">{!date||!time||!zone?"Choose an exact date, start time and time zone to export.":"Check duration and local time. Ambiguous or skipped clock times cannot be exported."}</p>}
      {times&&times.start.getTime()<now&&<p role="alert">This event starts in the past. Check the date before exporting.</p>}
      <div className="exports">
        <div className="relative"><button className="primary" disabled={!entry} aria-expanded={open} onClick={()=>setOpen(!open)}><CalendarPlus/>Add to Calendar<ChevronDown/></button>
          {open&&urls&&<div className="panel options">
            <a href={urls.google} target="_blank" rel="noreferrer">Google Calendar <ExternalLink/></a>
            <button onClick={download}>Apple Calendar (.ics) <Download/></button>
            <a href={urls.outlook} target="_blank" rel="noreferrer">Outlook Calendar <ExternalLink/></a>
            <button onClick={download}>Download .ics file <Download/></button>
          </div>}
        </div>
        <button className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(summary);setMessage("Copied.")}catch{setMessage(summary)}}}><Copy/>Copy summary</button>
      </div>
      <p className="whitespace-pre-wrap" role="status">{message}</p>
    </section>
    <div className="flex justify-between mt-8 text-violet-700"><button onClick={back}>← Back to review</button><button onClick={reset}>Analyze another chat →</button></div>
  </div>;
}
