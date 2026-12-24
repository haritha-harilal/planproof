import type {Plan} from "./extraction";
import {eventPattern,suggest} from "./manual";
import {speech,cleanExport as clean} from "./reminder";

export const samples=[
  ["Workshop reschedule","Maya: Friday workshop, 4 PM in Room 204.\nLeo: Should we bring ID?\nMaya: Yes. Moved to 5 PM. Room 302 confirmed."],
  ["Unanswered requirements","Maya: Friday workshop, 4 PM in Room 204.\nLeo: Should we bring ID?\nMaya: Moved to 5 PM. Room 302 confirmed."],
  ["Office relocation","Ari: Team meeting Monday at 10 AM in Room 101.\nJo: We relocated to Building B."],
  ["Trip postponement","Ari: Team trip Saturday at 8 AM at Central Station.\nJo: Postponed to Sunday at 9 AM."],
  ["Cancellation","Jo: Design workshop Wednesday at 3 PM in Studio A.\nAri: The workshop is cancelled."],
  ["Conflicting updates","Maya: Friday workshop at 4 PM in Room 204.\nLeo: I think it is Room 302 now?"],
  ["Multiple events","Maya: Design workshop Friday at 4 PM in Room 204.\nMaya: Moved to 5 PM. Room 302 confirmed.\nLeo: Team lunch Saturday at 1 PM at Garden Cafe."],
];
export const messageLines=(text:string)=>Array.from(text.matchAll(/[^\r\n]+/g),m=>({
  start:m.index,end:m.index+m[0].length,quote:m[0],
})).filter(m=>m.quote.trim()).map((m,i)=>({...m,source:i+1}));

// Strip common chat export prefixes for parsing only. Evidence always uses the original line.

export function splitEvents(text:string){
  const groups=new Map<string,string[]>();
  let active="", intro:string[]=[];
  for(const {quote} of messageLines(text)){
    const body=speech(quote);
    const name=body.match(eventPattern)?.[0].toLowerCase();
    if(name){
      const type=name.split(" ").at(-1)!;
      const matching=[...groups.keys()].filter(k=>k.split(" ").at(-1)===type);
      if(groups.has(name))active=name;
      else if(name===type && matching.length===1)active=matching[0];
      else if(!active || /\b(?:at|on|am|pm|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|today)\b|\d/i.test(body)){
        active=name;groups.set(active,intro);intro=[];
      }
    }
    (groups.get(active)??intro).push(quote);
  }
  return groups.size<2?[text]:Array.from(groups.values(),lines=>lines.join("\n"));
}

export function localPlan(text:string,excluded:number[]=[]):Plan{
  const lines=messageLines(text);
  const original=lines.map(l=>clean(l.quote));
  const skipped=new Set(excluded);
  const positions=lines.map((_,i)=>i).filter(i=>!skipped.has(i));
  const {candidates,conflicts}=suggest(positions.map(i=>original[i]),original,positions);
  const plan:Plan=[];
  for(const {field,index,value,kind,answer} of candidates){
    let row=plan.find(r=>r.field===field);
    if(!row){
      row={field,history:[],current:undefined,pending:conflicts.has(field)};
      plan.push(row);
    }
    const fact={...lines[positions[index]],field,value,kind,answer:answer===undefined?undefined:lines[positions[answer]]};
    row.history.push(fact);
    if(kind==="confirmed")row.current=fact;
  }
  const stop=lines.find(l=>/\b(cancel(?:led|ed|lation)?|called off|will not take place)\b/i.test(l.quote));
  if(stop){
    const fact={...stop,field:"Cancellation" as const,value:"Cancelled",kind:"confirmed" as const,answer:undefined};
    plan.push({field:"Cancellation",current:fact,history:[fact],pending:false});
  }
  return plan;
}
export function describe(plan:Plan){
  const read=(key:string)=>plan.find(r=>r.field===key)?.current?.value;
  return {name:read("Event")||plan[0]?.history[0]?.quote||"Untitled event",details:[read("Date"),read("Time"),read("Location")].filter(Boolean).join(" · ")};
}
