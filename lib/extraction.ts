import {eventGroups} from "./events";
import {deniesCancellation,scheduleDecision,scheduleField} from "./updates";
import {clock} from "./calendar";
import {answeredTask,unanswered,directTask,negativeTask,retractsTask,speech} from "./reminder";
import { z } from "zod";

const claim = z.object({
  field: z.enum(["Event", "Date", "Time", "Timezone", "Location", "Duration", "Requirement", "Cancellation"]),
  value: z.string(),
  source: z.number().int(),
  quote: z.string(),
  kind: z.enum(["confirmed", "uncertain", "conflict"]),
});
export const modelOutput = z.object({
  events:z.array(z.object({claims:z.array(claim.omit({quote:true}))})),
});
export const extraction = z.object({
  events: z.array(z.object({ claims: z.array(claim) })),
});

export function sentences(text: string) {
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  return Array.from(segmenter.segment(text), ({ segment, index }) => ({
    start: index + segment.length - segment.trimStart().length,
    quote: segment.trim(),
  })).filter(x => x.quote).map((s,i) => ({...s, source:i+1, end:s.start+s.quote.length}));
}

// Bind model IDs to immutable server-side spans. Never search other sentences for a match.
export function verifyModel(text:string, data:unknown){
  const sources=sentences(text);
  const {events}=modelOutput.parse(data);
  const provided=z.object({events:z.array(z.object({claims:z.array(z.object({source:z.number(),quote:z.string().optional()}))}))}).parse(data);
  for(const event of provided.events)for(const c of event.claims){
    if(sources[c.source-1]&&c.quote!==undefined&&c.quote!==sources[c.source-1].quote)throw Error("source-quote");
  }
  return verify(text,{events:events.map(({claims})=>{
    // Derive reminders independently from an unambiguous exchange within a single event.
    // Only replace the model's wording on these two source IDs. Other claims must still verify.
    const pairs=new Map<number,{question:typeof sources[number];value:string}>();
    const anchored=(id:number)=>claims.some(c=>c.field!=="Requirement"&&c.field!=="Cancellation"&&c.kind==="confirmed"&&c.source===id);
    if(events.length===1)for(const question of sources){
      const answer=sources[question.source];
      if(!answer || !anchored(question.source-1) || !anchored(answer.source+1))continue;
      const value=answeredTask(question.quote,answer.quote);
      if(value && !sources.slice(answer.source).some(s=>retractsTask(s.quote,value))){
        pairs.set(question.source,{question,value});
        pairs.set(answer.source,{question,value});
      }
    }

    // Single-event chat only. Unanswered questions are options, never confirmed facts.
    const questions=new Map<number,string>();
    if(events.length===1 && claims.some(c=>c.field!=="Requirement"&&c.field!=="Cancellation")){
      for(const q of sources){
        const task=unanswered(q.quote,sources[q.source]?.quote??"");
        if(task && !sources.slice(q.source).some(s=>retractsTask(s.quote,task)) && !pairs.has(q.source))questions.set(q.source,task);
      }
    }
    const bound=claims.map(item=>{
      const source=sources[item.source-1];
      if(!source)throw Error("source-index");
      const value=item.value.trim();
      if(!value || value.length>250)throw Error("source-value");
      // An answer can cite an action only when its immediately preceding question supplies it.
      if(item.field==="Requirement"){
        const questionValue=questions.get(item.source);
        if(questionValue && item.kind!=="conflict")return {...item,...source,value:questionValue,kind:"uncertain" as const};
        const pair=pairs.get(item.source);
        if(pair && item.kind!=="conflict")return {...item,...pair.question,value:pair.value};
        const question=sources[item.source-2];
        const task=question&&answeredTask(question.quote,source.quote);
        const token=value.toLowerCase().replace(/[.!]$/,"");
        if(task && [task.toLowerCase(),"bring",task.slice(6).toLowerCase()].includes(token)){
          return {...item,...question,value:task};
        }
      }
      let original:string|undefined;
      if(item.field==="Time" && clock(value)){
        const matches=source.quote.match(/\b\d{1,2}(?:[:.]\d{2})?\s*[ap]\.?\s*m\b\.?|\b\d{1,2}:\d{2}\b/gi)??[];
        original=matches.find(m=>clock(m)===clock(value))?.replace(/([ap]m)\.$/i,"$1");
      } else {
        const lower=source.quote.toLowerCase();
        const pos=lower.indexOf(value.toLowerCase());
        if(pos>=0&&!/[\p{L}\p{N}]/u.test(source.quote[pos-1]??"")&&!/[\p{L}\p{N}]/u.test(source.quote[pos+value.length]??""))
          original=source.quote.slice(pos,pos+value.length);
      }
      if(!original)throw Error("source-value");
      if(item.field==="Requirement"){
        const action=directTask(source.quote);
        if(action && action.toLowerCase().includes(original.toLowerCase()))original=action;
      }
      return {...item,...source,value:original};
    });
    // Only associate an omitted task when the exchange is bracketed by this single event.
    if(events.length===1 && !bound.some(c=>c.field==="Requirement")){
      for(const q of sources){
        const direct=directTask(q.quote);
        if(direct && bound.some(c=>c.source===q.source-1 && c.kind==="confirmed") &&
            !sources.slice(q.source).some(s=>retractsTask(s.quote,direct))){
          bound.push({...q,field:"Requirement",value:direct,kind:"confirmed"});
        }
        const pair=pairs.get(q.source);
        if(pair?.question===q)bound.push({...q,field:"Requirement",value:pair.value,kind:"confirmed"});
      }
    }

    for(const [source,value] of questions){
      if(!bound.some(c=>c.field==="Requirement"&&c.source>=source))
        bound.push({...sources[source-1],field:"Requirement",value,kind:"uncertain"});
    }
    return {claims:bound};
  })});
}

export function verify(text: string, data: unknown) {
  const sources = sentences(text);
  const { events } = extraction.parse(data);
  if (events.length > 10) throw Error("Too many events");
  const groups=eventGroups(text);
  const owners=new Map<number,number>();
  if(groups.length>1){
    const lines=new Map(groups.flatMap((group,i)=>group.map(line=>[line.start,i] as const)));
    for(const s of sources){
      const start=Math.max(text.lastIndexOf("\n",s.start),text.lastIndexOf("\r",s.start))+1;
      const group=lines.get(start);
      if(group!==undefined)owners.set(s.source,group);
    }
  }
  const anchors=new Map<number,number>();
  events.forEach(({claims},i)=>{
    for(const c of claims)if(c.field==="Event"){
      if(anchors.has(c.source) && anchors.get(c.source)!==i)throw Error("source-event");
      anchors.set(c.source,i);
    }
  });
  return events.map(({claims},eventIndex) => {
    if (!claims.length || claims.length > 80) throw Error("Invalid claim count");
    const seen = new Set<string>();
    const latest = new Map<string,string>();
    const membership = new Set<number>();
    const checked = claims.sort((a,b) => a.source-b.source).map(item => {
      const s = sources[item.source-1];
      if (!s) throw Error("source-index");
      if (item.quote !== text.slice(s.start,s.end)) throw Error("source-quote");
      if (!item.value.trim() || !s.quote.includes(item.value) || item.value.length > 250) throw Error("source-value");
      const group=owners.get(item.source);
      if(group!==undefined)membership.add(group);
      if(membership.size>1 || (anchors.has(item.source) && anchors.get(item.source)!==eventIndex))
        throw Error("source-event");
      const tentative = /[?]|\b(maybe|perhaps|might|possibly|tentative|unconfirmed|probably|i think|not sure)\b/i.test(s.quote);
      return {...item, ...s, kind: tentative && item.kind!=="conflict" ? "uncertain" as const : item.kind};
    }).filter(f => {
      const key = JSON.stringify([f.field,f.value,f.quote,f.kind]);
      const repeated=seen.has(key);
      seen.add(key);
      if(scheduleField(f.field)){
        const decision=scheduleDecision(speech(f.quote),f.value,latest.get(f.field),repeated,f.kind);
        if(!decision)return false;
        f.kind=decision;
        if(decision==="confirmed")latest.set(f.field,f.value);
      }else if(repeated || (f.field==="Cancellation" && deniesCancellation(speech(f.quote))))return false;
      return true;
    });
    const facts = checked.flatMap(item=>{
      if(item.field!=="Requirement")return [{...item,answer:undefined as typeof sources[number]|undefined}];
      const isReply=/^(yes(?:,?\s+please)?|no|ok|okay|sure|yep|yeah)[.!]?$/i.test(speech(item.value));
      const question=sources[item.source-(isReply?2:1)];
      const answer=question && sources[question.source];
      const task=question&&answer&&answeredTask(question.quote,answer.quote);
      if(task && answer && (isReply || task.includes(item.value)) &&
        !sources.slice(answer.source).some(s=>retractsTask(s.quote,task))){
        return [{...item,...question,value:task,kind:item.kind==="conflict"?"conflict" as const:"confirmed" as const,answer}];
      }

      const pending=question && unanswered(question.quote,answer?.quote??"");
      if(pending && !isReply && !sources.slice(question.source).some(s=>retractsTask(s.quote,pending)))
        return [{...item,value:pending,kind:item.kind==="conflict"?"conflict" as const:"uncertain" as const,answer:undefined}];
      const action=directTask(item.quote);
      if(/\bbring\b/i.test(item.quote)&&(!action||sources.slice(item.source).some(s=>retractsTask(s.quote,action))))return [];
      if(isReply || negativeTask.test(item.quote) || (question?.quote.includes("?") && /^no\b/i.test(speech(answer?.quote??""))))return [];
      return [{...item,answer:undefined}];
    }).filter((f,i,all)=>all.findIndex(a=>a.field===f.field&&a.source===f.source&&a.value===f.value&&a.kind===f.kind)===i);
    return Array.from(new Set(facts.map(f => f.field)), field => {
      const history = facts.filter(f => f.field === field);
      const confirmed = history.filter(f => f.kind === "confirmed");
      const current = confirmed.at(-1);
      const pending = history.some(f => f.kind !== "confirmed" && f.source >= (current?.source ?? 0)) ||
        new Set(confirmed.filter(f => f.source === current?.source).map(f => f.value)).size > 1;
      return {field, history, current, pending};
    });
  }).filter(plan=>plan.length>0);
}

export type Plan = ReturnType<typeof verify>[number];
