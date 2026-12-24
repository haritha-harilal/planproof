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
    const lastRetraction=sources.findLastIndex(s=>retractsTask(s.quote))+1;
    const anchored=(id:number)=>claims.some(c=>c.field!=="Requirement"&&c.field!=="Cancellation"&&c.kind==="confirmed"&&c.source===id);
    if(events.length===1)for(const question of sources){
      const answer=sources[question.source];
      if(!answer || question.source<lastRetraction || !anchored(question.source-1) || !anchored(answer.source+1))continue;
      const value=answeredTask(question.quote,answer.quote);
      if(value){
        pairs.set(question.source,{question,value});
        pairs.set(answer.source,{question,value});
      }
    }

    // Single-event chat only. Unanswered questions are options, never confirmed facts.
    const questions=new Map<number,string>();
    if(events.length===1 && claims.some(c=>c.field!=="Requirement"&&c.field!=="Cancellation")){
      for(const q of sources){
        const task=unanswered(q.quote,sources[q.source]?.quote??"");
        if(task && q.source>lastRetraction && !pairs.has(q.source))questions.set(q.source,task);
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
            !sources.slice(q.source).some(s=>negativeTask.test(s.quote))){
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
  return events.map(({claims}) => {
    if (!claims.length || claims.length > 80) throw Error("Invalid claim count");
    const seen = new Set<string>();
    const checked = claims.sort((a,b) => a.source-b.source).map(item => {
      const s = sources[item.source-1];
      if (!s) throw Error("source-index");
      if (item.quote !== text.slice(s.start,s.end)) throw Error("source-quote");
      if (!item.value.trim() || !s.quote.includes(item.value) || item.value.length > 250) throw Error("source-value");
      const tentative = /[?]|\b(maybe|perhaps|might|possibly|tentative|unconfirmed|probably|i think|not sure)\b/i.test(s.quote);
      return {...item, ...s, kind: tentative && item.kind!=="conflict" ? "uncertain" as const : item.kind};
    }).filter(f => {
      const key = JSON.stringify([f.field,f.value,f.quote,f.kind]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const facts = checked.flatMap(item=>{
      if(item.field!=="Requirement")return [{...item,answer:undefined as typeof sources[number]|undefined}];
      const isReply=/^(yes|no|ok|okay|sure|yep|yeah)[.!]?$/i.test(speech(item.value));
      const question=sources[item.source-(isReply?2:1)];
      const answer=question && sources[question.source];
      const task=question&&answer&&answeredTask(question.quote,answer.quote);
      if(task && answer && (isReply || task.includes(item.value)) &&
        !sources.slice(answer.source).some(s=>retractsTask(s.quote))){
        return [{...item,...question,value:task,kind:item.kind==="conflict"?"conflict" as const:"confirmed" as const,answer}];
      }

      const pending=question && unanswered(question.quote,answer?.quote??"");
      if(pending && !isReply && !sources.slice(question.source).some(s=>retractsTask(s.quote)))
        return [{...item,value:pending,kind:item.kind==="conflict"?"conflict" as const:"uncertain" as const,answer:undefined}];
      if(/\bbring\b/i.test(item.quote)&&(!directTask(item.quote)||sources.slice(item.source).some(s=>retractsTask(s.quote))))return [];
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
