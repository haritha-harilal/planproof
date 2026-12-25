import {answeredTask,unanswered,directTask,retractsTask,speech} from "./reminder";
import {possibleCancellation, scheduleDecision, scheduleField, updateWords} from "./updates";

export const eventPattern=/\b(?:(?:design |writing )?workshop|(?:team |office |project |client )?meeting|(?:team )?lunch|(?:office )?relocation|(?:team |school )?trip|flight|dinner|training|practice|rehearsal|interview|class|appointment|conference|concert|webinar|exam|tour|pickup|birthday|party)\b/i;
export const dayPattern=/\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|\d{4}-\d\d-\d\d)\b/i;
export const timePattern=/\b(?:\d{1,2}(?:[:.]\d\d)?\s*[ap]\.?\s*m|\d{1,2}:\d\d)\b/i;

// Accept unfamiliar event headings only with a day and time, never an update phrase.
export function eventName(line:string){
  const known=line.match(eventPattern)?.[0];
  if(known)return known;
  const day=line.match(dayPattern);
  if(!day || !timePattern.test(line) || updateWords.test(line))return;
  const title=line.slice(0,day.index).trim().replace(/\s+on$/i,"");
  if(/^(?:we|it|is|meet|see|start|at|if|maybe|earlier|old|original|no|not|from)\b/i.test(title))return;
  if(/^\p{Lu}[\p{L}\d'-]*(?:\s+[\p{L}\d'-]+){0,3}$/u.test(title))return title;
}
export const labels=["Event","Date","Time","Location","Requirement","Duration","Timezone"] as const;
export type Draft=Partial<Record<typeof labels[number],string>>;

export function suggest(lines:string[],original=lines,positions?:number[]){

  let answerSource:number|undefined;
  const candidates:{field:keyof Draft;value:string;index:number;kind:"confirmed"|"uncertain"|"conflict";answer?:number}[]=[];
  const fields:Draft={};
  const sources:Partial<Record<keyof Draft,number>>={};
  const conflicts=new Set<keyof Draft>();
  let cancelled=false;
  const seen=new Set<string>();
  lines.forEach((raw,index)=>{
    const line=speech(raw);
    const repeated=seen.has(line);
    seen.add(line);
    if(possibleCancellation(line))cancelled=true;
    const uncertain=/\?|\b(maybe|might|think|possibly|tentative|unconfirmed|not sure|perhaps)\b/i.test(line);
    const update=updateWords.test(line);
    function put(key:keyof Draft,value?:string,answered=false){
      if(!value)return;
      let kind:"confirmed"|"uncertain"|"conflict"|undefined="confirmed";
      if(scheduleField(key))kind=scheduleDecision(line,value,fields[key],repeated,kind);
      else if(repeated)return;
      else if(uncertain && !answered)kind="uncertain";
      else if(fields[key] && fields[key]!==value && !update)kind="conflict";
      if(!kind)return;
      candidates.push({field:key,value,index,kind,answer:answered?index+1:undefined});
      if(kind!=="confirmed"){conflicts.add(key);return;}
      if(update||answered)conflicts.delete(key);
      fields[key]=value;
      sources[key]=index;
    }
    put("Event",eventName(line));
    put("Date",line.match(/\b(?:\d{1,2} [a-z]{3,9}|[a-z]{3,9} \d{1,2}),? \d{4}\b/i)?.[0]??line.match(/\b\d{4}-\d\d-\d\d\b/)?.[0]??line.match(/\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/i)?.[0]);
    put("Time",line.match(timePattern)?.[0]);
    put("Location",line.match(/\b(?:Room|Lab|Hall|Studio|Office|Building|Gate)\s+(?!meeting\b|relocation\b)[\w-]+\b|\b[\p{Lu}][\p{L}]+ (?:Caf[eé]|Park|Station|Center)\b/iu)?.[0]);
    put("Duration",line.match(/\b\d+\s*(?:minutes?|mins?|hours?|hrs?)\b/i)?.[0]);
    put("Timezone",line.match(/\b(?:UTC|GMT|[A-Z]{2,4}T|[A-Za-z_]+\/[A-Za-z_]+)\b/)?.[0]);
    if(repeated)return;
    const pos=positions?.[index]??index;
    const next=lines[index+1];
    const adjacent=!positions||positions[index+1]===pos+1;
    const task=next&&adjacent?answeredTask(raw,next.split(/(?<=[.!?])\s+/)[0]):undefined;
    const pending=unanswered(raw,original[pos+1]?.split(/(?<=[.!?])\s+/)[0]??"");
    const reminder=task??pending??(!uncertain?line.split(/(?<=[.!?])\s+/).map(directTask).find(Boolean):undefined);
    if(reminder && !original.slice(pos).some(message=>
      message.split(/(?<=[.!?])\s+/).some(part=>retractsTask(part,reminder)))){
      put("Requirement",reminder.replace(/^b/,"B"),!!task);
      if(sources.Requirement===index)answerSource=task?index+1:undefined;
    }
  });
  return {fields,conflicts,sources,cancelled,answerSource,candidates};
}
