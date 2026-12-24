import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bell, Calendar, CalendarDays, Check, Clock3, Globe, Link2, MapPin, MessageSquare, Pencil, Timer, TriangleAlert } from "lucide-react";
import type { Plan } from "../lib/extraction";
import Confirmed from "./confirmed";

type Row = Plan[number];
type Fact = Row["history"][number];
type Field = Row["field"];
type Props = { plans:Plan[]; index:number; switchEvent?:()=>void; manual?:boolean; eventName?:string; selection?:React.ReactNode; returnToAI?:()=>void; text:string; reset:()=>void; back:()=>void };
const icons = {Event:CalendarDays, Date:Calendar, Time:Clock3, Timezone:Globe, Duration:Timer, Location:MapPin, Requirement:Bell, Cancellation:TriangleAlert};
const names = {Event:"Event", Date:"Date", Time:"Time", Timezone:"Time zone", Duration:"Duration", Location:"Location", Requirement:"Reminder", Cancellation:"Cancellation"};
const order = Object.keys(icons);
function display(fact?:Fact) {
  return fact?.field==="Requirement" ? fact.value.replace(/^b/,"B") : fact?.value;
}
function evidence(facts:Fact[]) {
  const spans = facts.flatMap(f=>f.answer?[f,f.answer]:[f]);
  return Array.from(new Map(spans.map(s=>[s.source,s])).values()).sort((a,b)=>a.start-b.start);
}

function Conversation({text,facts,warning,scope}:{scope?:{start:number;end:number}[];text:string;facts:Fact[];warning:boolean}) {
  const list=useRef<HTMLDivElement>(null);
  const spans=evidence(facts);
  const last=spans.at(-1)?.source;
  useEffect(()=>{
    const box=list.current;
    const target=box?.querySelector<HTMLElement>("mark[data-latest]");
    if(box && target) box.scrollTop=target.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop-box.clientHeight/2;
  },[last]);
  return <section className="rv-chat">
    <h2><MessageSquare/>Original conversation</h2>
    <div className="rv-scroll" ref={list} tabIndex={0} aria-label="Messages with highlighted sources">
      {Array.from(text.matchAll(/[^\r\n]+/g),m=>{
        const line=m[0], offset=m.index;
        if(!line.trim() || (scope&&!scope.some(f=>f.start<offset+line.length&&f.end>offset)))return null;
        const speaker=line.match(/^\s*([\p{L}][\p{L}\p{M}\d ._'-]{0,35}):\s+/u);
        const name=speaker?.[1];
        const start=offset+(speaker?.[0].length??0),end=offset+line.length;
        const hits=spans.filter(s=>s.start<end && s.end>start);
        let cursor=start;
        const parts=hits.map(s=>{
          const before=text.slice(cursor,Math.max(cursor,s.start));
          const fragment=text.slice(Math.max(start,s.start),Math.min(end,s.end));
          cursor=Math.min(end,s.end);
          return <span key={s.source}>{before}<mark data-latest={s.source===last||undefined}>{fragment}</mark></span>;
        });
        return <div key={offset} className="rv-msg" data-active={hits.length>0||undefined} data-warn={warning&&hits.some(h=>h.source===last)||undefined}>
          <span aria-hidden="true">{name?.[0].toUpperCase()||<MessageSquare size={16}/>}</span>
          <div>{name&&<strong>{name}</strong>}<p>{parts}{text.slice(cursor,end)}</p></div>
        </div>;
      })}
    </div>
  </section>;
}

export default function Review({plans,index,text,reset,back,switchEvent,manual,eventName,selection,returnToAI}:Props) {
  const sourceRows=plans[index];
  const rows=[...sourceRows];
  if(manual)for(const field of ["Event","Date","Time","Location","Requirement"] as const){
    if(!rows.some(r=>r.field===field))rows.push({field,history:[],current:undefined,pending:false});
  }
  rows.sort((a,b)=>order.indexOf(a.field)-order.indexOf(b.field));
  const cancelled=rows.some(r=>r.field==="Cancellation");
  const [choices,setChoices]=useState<Partial<Record<Field,number|string>>>(eventName?{Event:eventName}:{});
  const [done,setDone]=useState(false);
  const [editing,setEditing]=useState<Field>();
  const [active,setActive]=useState<Field>(()=>(rows.find(r=>r.field==="Cancellation")??rows.find(r=>r.pending)??rows.find(r=>r.history.length>1)??sourceRows[0]??rows[0]).field);
  const title=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{if(!done)title.current?.focus()},[done]);
  const unresolved=rows.filter(r=>r.pending && choices[r.field]===undefined);
  function value(row:Row){
    const choice=choices[row.field];
    return typeof choice==="string"?choice:display(choice===undefined?row.current:row.history[choice]);
  }
  function sources(row:Row){
    const choice=choices[row.field];
    if(typeof choice==="number" && choice>=0)return [row.history[choice]];
    if(editing===row.field || !row.current)return row.history;
    if(row.pending)return row.history.filter(f=>f.source>=row.current!.source);
    return [row.current];
  }
  const selected=rows.find(r=>r.field===active)!;
  const fields=Object.fromEntries(rows.filter(r=>value(r)).map(r=>[r.field,value(r)]));
  const blocked=cancelled||!!unresolved.length||!Object.keys(fields).length||!!editing||(manual&&!fields.Event);
  if(done&&!blocked)return <main className="flow glow">
    <Confirmed fields={fields} manual={Object.keys(choices).filter(k=>fields[k])} back={()=>setDone(false)} reset={reset}/>
  </main>;

  function choose(field:Field,choice?:number|string){
    const next={...choices};
    if(choice===undefined)delete next[field];
    else next[field]=choice;
    setChoices(next);
    setActive(field);
    setEditing(undefined);
    document.getElementById("detail-"+field)?.focus({preventScroll:true});
  }
  function detail(row:Row){
    const {field,history,current}=row;
    const event=field==="Event", Icon=icons[field], name=names[field];
    const picked=choices[field], open=editing===field, pending=unresolved.includes(row)&&!cancelled;
    const previous=history.filter(f=>f.kind==="confirmed" && f!==current && f.source< (current?.source??0)).at(-1);
    const changed=previous&&previous.value!==current?.value&&picked===undefined&&!pending;
    const question=pending && field==="Requirement" && history.length===1 && history[0].kind==="uncertain" && history[0].quote.includes("?");
    const label=value(row) || (question?display(history[0]):undefined) || (!history.length?"Add "+name.toLowerCase():undefined) || (picked===-1?"Left out":event?"Untitled event":cancelled?history.at(-1)?.value:"Not confirmed");
    const facts=sources(row);
    const show=active===field;
    return <div className={event?"rv-item rv-event":"rv-item"} key={field}>
      <div className="rv-row" data-selected={show||undefined}>
        <button className="rv-source" id={"detail-"+field} aria-pressed={show} aria-label={"Show sources for "+name+", "+label}
          onClick={()=>{setActive(field);if(!history.length&&!cancelled)setEditing(field)}}>
          <Icon aria-hidden="true"/>
          {!event&&<span>{name}</span>}
          <span className="rv-value">
            {changed&&<><s>{display(previous)}</s><ArrowRight aria-label="changed to"/></>}
            <strong role={event?"heading":undefined} aria-level={event?2:undefined}>{label}</strong>
            {pending&&current&&<small>Last confirmed</small>}
            {picked!==undefined&&picked!==-1&&<small>{typeof picked==="string"?"Edited by you":"Chosen by you"}</small>}
          </span>
          {show&&!!facts.length&&<Link2 className="rv-link" aria-hidden="true"/>}
        </button>
        {!cancelled&&!question&&<button className="rv-pencil" title={"Edit "+name} aria-label={"Edit "+name} aria-expanded={open}
          onClick={()=>{setActive(field);setEditing(open?undefined:field)}}><Pencil size={16}/></button>}
      </div>
      {show&&facts.length>0&&<div className="rv-context">
        <b><Link2 size={14}/>{typeof picked==="string"?"Original sources":"Supporting messages"}</b>
        {evidence(facts).map(s=><p key={s.source}>{text.slice(s.start,s.end)}</p>)}
      </div>}
      {(open||pending)&&<div className={pending?"rv-options rv-warning":"rv-options"} role="group" aria-label={name+" choices"}>
        {pending&&<strong><TriangleAlert size={18}/>{question?"Unconfirmed reminder":history.at(-1)?.kind==="uncertain"?history.at(-1)?.value+" is unconfirmed":"Choose the correct "+name.toLowerCase()}</strong>}
        {(pending||history.length>1)&&history.map((fact,i)=>
          <button key={i} aria-pressed={picked===i} onClick={()=>choose(field,i)}
            title={fact.quote}>{question?"Include reminder":(fact.source===current?.source&&fact.value===current.value?"Keep ":"Use ")+display(fact)}
            {!pending&&fact.kind!=="confirmed"?" ("+fact.kind+")":""}</button>)}
        {!(manual&&event)&&<button onClick={()=>choose(field,-1)}>Leave out</button>}
        {picked!==undefined&&<button onClick={()=>choose(field)}>Reset</button>}
        {open&&<form onSubmit={e=>{
          e.preventDefault();
          const input=e.currentTarget.elements.namedItem("manual") as HTMLInputElement;
          if(input.value.trim())choose(field,input.value.trim());
        }} onKeyDown={e=>{if(e.key==="Escape"){setEditing(undefined);document.getElementById("detail-"+field)?.focus()}}}>
          <input name="manual" aria-label={"New "+name} defaultValue={value(row)} required pattern=".*\S.*" maxLength={250}/>
          <button type="submit">Save</button>
          <button type="button" onClick={()=>setEditing(undefined)}>Cancel</button>
        </form>}
      </div>}
    </div>;
  }
  const event=rows.find(r=>r.field==="Event");
  return <main className="flow glow rv">
    <div className="steps"><span><b><Check size={17}/></b>Input</span><i/><span aria-current="step"><b>2</b>Review</span><i/><span><b>3</b>Confirm</span></div>
    <h1 ref={title} tabIndex={-1}>Review changes</h1>
    <div className="panel rv-card">
      {(selection||switchEvent||returnToAI)&&<div className="review-tools">
        {switchEvent&&<button className="link" onClick={switchEvent}>Switch event</button>}
        {returnToAI&&<button className="link" onClick={returnToAI}>Back to edited text</button>}
        {selection}
      </div>}
      {cancelled&&<p role="alert" className="rv-warning">Cancellation detected. Check the original wording before acting. Confirmation is disabled.</p>}
      <div className="rv-grid">
        <Conversation scope={plans.length>1?evidence(rows.flatMap(r=>r.history)):undefined} text={text} facts={sources(selected)} warning={unresolved.includes(selected)}/>
        <section className="rv-plan" aria-label="Plan details">
          {event?detail(event):<h2><CalendarDays/>Your plan</h2>}
          <p className="rv-hint">{manual&&!fields.Event?"Add an event name to continue.":"Select a detail to see its source."}</p>
          {rows.filter(r=>r!==event).map(detail)}
          <span className="sr-only" role="status">{names[active]} sources. {evidence(sources(selected)).map(s=>s.quote).join(" ")}</span>
        </section>
      </div>
      <div className="rv-actions">
        <button onClick={back}><ArrowLeft/>Edit conversation</button>
        {!cancelled&&<button className="primary" disabled={blocked} onClick={()=>setDone(true)}>Confirm plan<ArrowRight/></button>}
      </div>
    </div>
  </main>;
}
