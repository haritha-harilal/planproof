import {useState,useRef,useEffect} from "react";
import {Calendar,CalendarPlus,Clock3,MapPin,Bell,Check,Copy,ChevronDown,Globe,Download,ExternalLink} from "lucide-react";
import {calendarDate,initialZone,weekday,clock,ics,links,minutes,schedule} from "../lib/calendar";

type Details=Partial<Record<"Event"|"Time"|"Date"|"Location"|"Requirement"|"Duration"|"Timezone",string>>;
const presets=[15,30,45,60,90,120];
export default function Confirmed({fields,manual=[],back,reset}:{fields:Details;manual?:string[];back:()=>void;reset:()=>void}){
  const known=minutes(fields.Duration);
  const [override,setDate]=useState<string>();
  const [time,setTime]=useState(clock(fields.Time));
  const [zone,setZone]=useState(()=>initialZone(fields.Timezone));
  const [preset,setPreset]=useState(!known?"60":presets.includes(known)?String(known):"custom");
  const [custom,setCustom]=useState(String(known||60));
  const [open,setOpen]=useState(false);
  const [message,setMessage]=useState("");
  const [uid]=useState(()=>crypto.randomUUID());
  const [now,setNow]=useState(()=>Date.now());
  const [reference]=useState(now);
  const [ack,setAck]=useState(false);
  const date=override??calendarDate(fields.Date,time,zone,reference);
  const inferred=override===undefined && date && !/\d/.test(fields.Date||"");
  const trigger=useRef<HTMLButtonElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus()},[]);
  const duration=Number(preset==="custom"?custom:preset);
  const times=schedule(date,time,zone,duration);
  const title=fields.Event||"Event";
  const entry=times&&{...times,title,location:fields.Location||"",note:fields.Requirement||""};
  const start=times?.start.getTime();
  const past=start!==undefined&&start<=now;
  const allowed=!!entry&&(!past||ack);
  const urls=allowed&&entry&&links(entry);
  useEffect(()=>{
    if(!start||past)return;
    const timer=setTimeout(()=>{setNow(Date.now());setOpen(false)},Math.min(2147483647,Math.max(1,start-Date.now()+1)));
    return ()=>clearTimeout(timer);
  },[start,past,now]);
  function safe(at:number){
    if(!entry)return false;
    if(!ack&&entry.start.getTime()<=at){setNow(at);setOpen(false);return false}
    return true;
  }
  const show=(d:Date)=>d.toLocaleString("en-US",{timeZone:zone,dateStyle:"full",timeStyle:"short"});
  const summary=[title,times?show(times.start)+" – "+show(times.end)+" ("+zone+")":[weekday(date),date,time,zone].filter(Boolean).join(" "),duration+" minutes",fields.Location,fields.Requirement].filter(Boolean).join("\n");
  const chosen=(field:string)=>manual.includes(field)&&<small>Chosen by you</small>;
  const zones=Array.from(new Set([zone,Intl.DateTimeFormat().resolvedOptions().timeZone,"UTC","Asia/Kolkata",...Intl.supportedValuesOf("timeZone")].filter(Boolean)));
  function download(at:number){
    if(!entry||!safe(at))return;
    try{
      const a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob([ics(entry,uid)],{type:"text/calendar;charset=utf-8"}));
      a.download="PlanProof.ics"; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),30000);setOpen(false);
    }catch{setMessage("Download failed. Copy your summary instead.");}
  }
  return <div className="confirmed" onChange={e=>{setOpen(false);setMessage("");if((e.target as HTMLInputElement).type!=="checkbox")setAck(false)}} onKeyDown={e=>{if(open && e.key==="Escape"){setOpen(false);trigger.current?.focus()}}}>
    <div className="steps"><span><b>✓</b> Input</span><i/><span><b>✓</b> Review</span><i/><span aria-current="step"><b>3</b> Confirm</span></div>
    <h1 ref={heading} tabIndex={-1}><Check/>Plan confirmed</h1>
    <section className="panel result">
      <h2><Calendar/>{title}</h2>
      <label><Calendar/>Date<div><span aria-live="polite">{weekday(date)}</span> {inferred?<small>Suggested date</small>:chosen("Date")}{!date&&fields.Date&&<small>Source: {fields.Date}</small>}<input aria-label="Exact date" type="date" value={date} onChange={e=>setDate(e.target.value)}/></div></label>
      <label><Clock3/>Start time<div>{fields.Time&&!clock(fields.Time)&&fields.Time}<input aria-label="Start time" type="time" value={time} onChange={e=>setTime(e.target.value)}/>{chosen("Time")}</div></label>
      <label><Globe/>Time zone<select aria-label="Time zone" value={zone} onChange={e=>setZone(e.target.value)}><option value="">Select time zone{fields.Timezone?" ("+fields.Timezone+")":""}</option>{zones.map(z=><option key={z}>{z}</option>)}</select></label>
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
      {past&&<div className="past-event">
        <strong role="alert">This event starts in the past.</strong>
        <label><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/>I want to export this past event.</label>
      </div>}
      <div className="exports">
        <div className="relative"><button ref={trigger} className="primary" disabled={!allowed} aria-expanded={open&&allowed} onClick={()=>{if(safe(Date.now()))setOpen(!open)}}><CalendarPlus/>Add to Calendar<ChevronDown/></button>
          {open&&urls&&<div className="panel options">
            <a onClick={e=>{if(!safe(Date.now()))e.preventDefault()}} href={urls.google} target="_blank" rel="noreferrer">Google Calendar <ExternalLink/></a>
            <button onClick={()=>download(Date.now())}>Apple Calendar (.ics) <Download/></button>
            <a onClick={e=>{if(!safe(Date.now()))e.preventDefault()}} href={urls.outlook} target="_blank" rel="noreferrer">Outlook Calendar <ExternalLink/></a>
            <button onClick={()=>download(Date.now())}>Download .ics file <Download/></button>
          </div>}
        </div>
        <button className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(summary);setMessage("Copied.")}catch{setMessage(summary)}}}><Copy/>Copy summary</button>
      </div>
      <p className="whitespace-pre-wrap" role="status">{message}</p>
    </section>
    <div className="flex justify-between mt-8 text-violet-700"><button onClick={back}>← Back to review</button><button onClick={reset}>Analyze another chat →</button></div>
  </div>;
}
