import type {Plan} from "./extraction";
import {possibleCancellation,updateWords} from "./updates";
import {eventName,dayPattern,timePattern,suggest} from "./manual";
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

type Message=ReturnType<typeof messageLines>[number];

// Keep offsets in the original input so server validation can check event ownership.
export function eventGroups(text:string){
  const groups:{name:string;day?:string;lines:Message[]}[]=[];
  let active:typeof groups[number]|undefined;
  let intro:Message[]=[];
  for(const line of messageLines(text)){
    const body=speech(line.quote);
    const name=eventName(body)?.toLowerCase();
    if(name){
      const day=body.match(dayPattern)?.[0].toLowerCase();
      const matches=groups.filter(g=>g.name===name || g.name.endsWith(" "+name));
      const dated=day && matches.find(g=>g.day===day);
      const separate=day && timePattern.test(body) && !updateWords.test(body)
        && !possibleCancellation(body) && !body.includes("?") && matches.every(g=>g.day && g.day!==day);
      if(dated)active=dated;
      else if(matches.length && !separate){
        if(matches.length>1 && possibleCancellation(body)){
          // Without a distinguishing date the cancellation might apply to either event.
          for(const group of matches)group.lines.push(line);
          continue;
        }
        if(!active || !matches.includes(active))active=matches.at(-1);
      }else if(!active || day || timePattern.test(body) || possibleCancellation(body) || /\b(?:at|on|tomorrow|today)\b|\d/i.test(body)){
        active={name,day,lines:intro};
        groups.push(active);
        intro=[];
      }
    }
    (active?.lines??intro).push(line);
  }
  return groups.map(g=>g.lines);
}

export function splitEvents(text:string){
  const groups=eventGroups(text);
  return groups.length<2?[text]:groups.map(lines=>lines.map(l=>l.quote).join("\n"));
}

export function cancellationLines(text:string){
  return messageLines(text).filter(l=>possibleCancellation(speech(l.quote)));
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
  const stop=cancellationLines(text)[0];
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
