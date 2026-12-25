export const cleanExport=(line:string)=>line.replace(/^[\u200e\u200f]?(?:\[\d[^\]]{1,54}\]\s*|\d{1,4}[./-]\d{1,2}[./-]\d{1,4},?\s+\d{1,2}:\d\d(?:\s*[ap]m)?\s+-\s+)/i,"");
export function speech(line:string){
  const clean=cleanExport(line);
  // A historical label is context, not a speaker name.
  if(/^(?:old|earlier|previous|original|prior|stale|outdated) (?:message|update|post|plan|schedule|notice):/i.test(clean))return clean;
  return clean.replace(/^[^:\n]{1,32}:\s+/,"").trim();
}

export const negativeTask=/\b(?:no|not|never|don['’]t|won['’]t|isn['’]t|aren['’]t|skip|without|instead|optional|unnecessary|forget|cancelled|canceled)\b/i;
const ambiguous=/\b(?:if|unless|maybe|possibly|perhaps|might|could|or|except|either|but|only|whether|depending|otherwise|alternatively|unsure|probably|tentative|instead|neither|nor|can|should|must|will|meet|change|move|ask|tell|send|pay|call|go|leave)\b/i;

// Accept a literal list from the source, never a model-generated shopping list.
function action(value?:string){
  if(!value || value.length>250 || negativeTask.test(value) || ambiguous.test(value))return;
  const items=value.slice(6).split(/\s*,\s*(?:and\s+)?|\s+(?:and|&)\s+/i);
  if(items.some(s=>!/^(\p{L}|\p{N})[\p{L}\p{M}\p{N} '’-]*$/u.test(s) ||
    /^(?:a|an|the|and|it|them|something|anything|that|this|bring)$|\b(?:bring|and)$/i.test(s)))return;
  return value;
}

export function directTask(quote:string){
  return action(speech(quote).match(/^(?:please\s+)?(bring [^.!?]+)[.!]?$/i)?.[1]);
}

export function questionTask(question:string){
  const match=speech(question).match(/^(?:should|must|can|do) (?:we|i) (?:need to )?(bring [^?!]+)\?$/i);
  return action(match?.[1]);
}

export function unanswered(question:string,reply:string){
  const task=questionTask(question);
  if(!task || /^(?:yes|nope|nah|ok|okay|sure|yep|yeah|please do)\b|^no(?:[.,!]|$)/i.test(speech(reply)) || retractsTask(reply,task))return;
  return task;
}

export function answeredTask(question:string,answer:string){
  if(!/^yes(?:,?\s+please)?[.!]?$/i.test(speech(answer)))return;
  const speaker=(s:string)=>cleanExport(s).match(/^([^:\n]{1,32}):\s+/)?.[1].trim().toLowerCase();
  if(speaker(question)&&speaker(question)===speaker(answer))return;
  return questionTask(question);
}

// Scope a later negative to this reminder. "No parking" does not retract "Bring ID".
export function retractsTask(line:string,task:string){
  const body=speech(line).toLowerCase();
  if(/^(?:no[.!]?$|not needed\b|no need[.!]?$|(?:but |only )?(?:if|unless|except)\b|(?:skip|forget|without) (?:it|that|them|this)\b)/i.test(body))return true;
  if(!negativeTask.test(body) && !/^(?:but|only|actually|just|perhaps|maybe)\b/i.test(body))return false;
  const objects=task.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(x=>!["bring","a","an","the","and","your","our"].includes(x))??[];
  const words=new Set(body.match(/[\p{L}\p{N}]+/gu));
  return objects.some(word=>words.has(word)) ||
    /\b(?:bring (?:it|them|anything|that)|nothing (?:needed|required)|no need to bring|not (?:needed|required)|only if)\b/.test(body);
}
