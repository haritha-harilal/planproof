export const labels=["Event","Date","Time","Location","Requirement","Duration","Timezone"] as const;
export type Draft=Partial<Record<typeof labels[number],string>>;

export function suggest(lines:string[]){
  const fields:Draft={};
  const sources:Partial<Record<keyof Draft,number>>={};
  const conflicts=new Set<keyof Draft>();
  let cancelled=false;
  const seen=new Set<string>();
  lines.forEach((raw,index)=>{
    const line=raw.replace(/^[^:\n]{1,32}:\s+/,"").trim();
    if(seen.has(line))return;
    seen.add(line);
    if(/\b(cancel(?:led|ed|lation)?|called off|will not take place)\b/i.test(line))cancelled=true;
    const uncertain=/\?|\b(maybe|might|think|possibly|tentative|unconfirmed|not sure|perhaps)\b/i.test(line);
    const update=/\b(moved|updated|changed|now|confirmed|instead|rescheduled)\b/i.test(line);
    function put(key:keyof Draft,value?:string,answered=false){
      if(!value)return;
      if(uncertain&&!answered){conflicts.add(key);return;}
      if(fields[key]&&fields[key]!==value&&!update){conflicts.add(key);return;}
      if(update||answered)conflicts.delete(key);
      fields[key]=value;
      sources[key]=index;
    }
    put("Event",line.match(/\b(?:design )?(?:workshop|meeting|practice|rehearsal|interview|class|appointment)\b/i)?.[0]);
    put("Date",line.match(/\b\d{4}-\d\d-\d\d\b/)?.[0]??line.match(/\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/i)?.[0]);
    put("Time",line.match(/\b(?:\d{1,2}(?::\d\d)?\s*[ap]m|\d{1,2}:\d\d)\b/i)?.[0]);
    put("Location",line.match(/\b(?:Room|Lab|Hall|Studio)\s+[\w-]+\b/i)?.[0]);
    put("Duration",line.match(/\b\d+\s*(?:minutes?|mins?|hours?|hrs?)\b/i)?.[0]);
    put("Timezone",line.match(/\b(?:UTC|GMT|[A-Z]{2,4}T|[A-Za-z_]+\/[A-Za-z_]+)\b/)?.[0]);
    const reminder=line.match(/\bbring [^.!?]+/i)?.[0];
    const yes=/^yes\b/i.test(lines[index+1]?.replace(/^[^:\n]{1,32}:\s+/,"")??"");
    if(reminder&&(!uncertain||yes))put("Requirement",reminder.replace(/^b/,"B"),yes);
  });
  return {fields,conflicts,sources,cancelled};
}
