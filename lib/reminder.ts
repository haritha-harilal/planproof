export const cleanExport=(line:string)=>line.replace(/^[\u200e\u200f]?(?:\[\d[^\]]{1,54}\]\s*|\d{1,4}[./-]\d{1,2}[./-]\d{1,4},?\s+\d{1,2}:\d\d(?:\s*[ap]m)?\s+-\s+)/i,"");
export function speech(line:string){
  return cleanExport(line).replace(/^[^:\n]{1,32}:\s+/,"").trim();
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
  if(/^(?:yes|no|nope|nah|ok|okay|sure|yep|yeah|not needed|don.t|skip|please do)\b/i.test(speech(reply)) || negativeTask.test(reply))return;
  return questionTask(question);
}

export function answeredTask(question:string,answer:string){
  if(!/^yes[.!]?$/i.test(speech(answer)))return;
  const speaker=(s:string)=>cleanExport(s).match(/^([^:\n]{1,32}):\s+/)?.[1].trim().toLowerCase();
  if(speaker(question)&&speaker(question)===speaker(answer))return;
  return questionTask(question);
}

export function retractsTask(line:string){
  // A separate logistics question does not undo the confirmed list.
  if (/^(?:maybe|perhaps) (?:room|hall|studio|lab) [\w-]+(?: now)?[.?!]?$/i.test(speech(line)))return false;
  return negativeTask.test(line)||/^(?:but|if|unless|maybe|only|except|actually|just|perhaps)\b/i.test(speech(line));
}
