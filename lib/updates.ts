// Both review paths must distinguish a mention from an instruction to change a plan.
export const updateWords = /\b(moved|updated|changed|now|confirmed|instead|rescheduled|postponed|relocated|switched|pushed back|brought forward|correction|new (?:time|date|venue|location))\b/i;
const tentative = /\?|\b(if|unless|depending on|provided that|in case|maybe|perhaps|might|possibly|tentative|unconfirmed|probably|think|not sure|could|would)\b/i;
const historical = /\b(?:(?:old|earlier|previous|original|outdated|prior|stale) (?:message|text|email|notice|update|post|plan|schedule|time|location)|originally|previously|used to|was going to|formerly)\b/i;
const denied = /\b(?:not|never|no longer|no change|no move|[a-z]+n['’]t)\b/i;
export const scheduleField = (field:string) => ["Time","Date","Duration","Timezone","Location"].includes(field);

const cancellationWords = /\b(cancel(?:led|ed|lation)?|called off|scrapped|will not take place|won['’]t (?:take place|go ahead)|no longer (?:happening|going ahead))\b/i;

// Unknown cancellation wording from an otherwise verified claim must still stop review.
export function deniesCancellation(text:string){
  return cancellationWords.test(text) && !possibleCancellation(text);
}

export function possibleCancellation(text:string){
  // Remove only declarative denials. A question or another cancellation still stops export.
  return text.split(/(?<=[.!?])\s+/).some(part=>{
    const statement = tentative.test(part) ? part : part.replace(
      /\b(?:(?:is|are|was|were|has|have|will)\s+not|(?:is|are|was|were|has|have)n['’]t|won['’]t|not|never)\s+(?:(?:been|be|being|actually)\s+)*(?:cancelled|canceled|called off)\b/gi,"");
    return cancellationWords.test(statement);
  });
}

type Kind = "confirmed" | "uncertain" | "conflict";

// Returning undefined omits a denied value, stale quotation or redundant copy.
// A repeated instruction after a different move might instead be a reversal.
export function scheduleDecision(text:string,value:string,current:string|undefined,
                                 repeated:boolean,kind:Kind):Kind|undefined {
  const part = text.split(/(?<=[.!?])\s+/).find(s=>s.includes(value)) ?? text;
  const changed = current !== undefined && current.toLowerCase() !== value.toLowerCase();
  if(historical.test(part))return;
  if(tentative.test(part))return kind==="conflict" ? kind : "uncertain";
  if(denied.test(part))return changed || !current ? undefined : "conflict";
  if(repeated)return changed && updateWords.test(part) ? "conflict" : undefined;
  if(changed && !updateWords.test(part) && kind==="confirmed")return "conflict";
  return kind;
}
