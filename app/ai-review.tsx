import ManualReview from "./manual-review";
import EventChooser from "./event-chooser";
import {cancellationLines,localPlan} from "../lib/events";
import Review from "./review";
import { useEffect, useRef, useState } from "react";
import type { Plan } from "../lib/extraction";

type Props = { draft:string; setDraft:(value:string)=>void; switchEvent?:()=>void; reset:()=>void; text: string; back: () => void };

export default function AiReview({draft,setDraft,switchEvent, reset, text, back }: Props) {
  const [adultDemo,setAdultDemo] = useState(false);
  const [plans,setPlans] = useState<Plan[]>();
  const [index,setIndex] = useState<number>();
  const [offline,setOffline]=useState<string>();
  const [busy,setBusy] = useState(false);
  const [failed,setFailed]=useState(false);
  const [error,setError] = useState("");
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus()},[offline,plans]);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  async function send() {
    setError("");
    setBusy(true);setFailed(false);
    const request = new AbortController();
    controller.current = request;
    try {
      for(let attempt=0;attempt<2;attempt++){
      const response = await fetch("/api/analyze", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({text:draft,consent:true,adultDemo}),signal:request.signal,
      });
      const result = await response.json();
      if(!response.ok && !attempt && ["source-value","source-index","validation","json","parts"].includes(result.stage)){
        if(request.signal.aborted)return;
        continue;
      }
      if (!response.ok) {setFailed(true);setError(result.error || "Analysis unavailable.");}
      else {
        const verified:Plan[]=result.plans;
        // Compare locally. Never put excluded text into a retry or an export.
        const stops=new Set(cancellationLines(draft).map(line=>line.quote.trim()));
        const removedStop=text!==draft && cancellationLines(text).some(line=>!stops.has(line.quote.trim()));
        if(removedStop){
          setFailed(true);
          setError("The original messages mention a possible cancellation. Review them locally before confirming. Only your edited copy was sent.");
        }else if(stops.size && !verified.some(plan=>plan.some(row=>row.field==="Cancellation"))){
          setFailed(true);
          setError("Possible cancellation in the messages. Review locally before proceeding.");
        }else{
          setPlans(verified);
          setIndex(verified.length===1?0:undefined);
        }
      }
      break;
      }
    } catch {
      setFailed(true);setError("Connection interrupted. Retry or review manually.");
    } finally {
      setBusy(false);
    }
  }

  if(offline!==undefined)return <ManualReview text={offline} reset={reset} back={back} switchEvent={switchEvent} returnToAI={()=>setOffline(undefined)}/>;
  if(plans?.length){
    if(index===undefined)return <EventChooser plans={plans} choose={setIndex} back={()=>setPlans(undefined)}/>;
    return <Review key={index} plans={plans} index={index} text={draft} reset={reset} back={back}
      switchEvent={plans.length>1?()=>setIndex(undefined):switchEvent}/>;
  }

  return <main className="flow glow">
    <h1 ref={heading} tabIndex={-1}>{plans ? "Review changes" : "Choose what to share"}</h1>
    <section className="panel form">
      {!plans ? <>
        <label>Text to send
          <textarea rows={7} disabled={busy} value={draft} onChange={e => {
            setAdultDemo(false); setDraft(e.target.value); setError("");
          }}/>
        </label>
        <p>Only the edited text above goes to the PlanProof server and Google Gemini when you choose Send. Your original draft stays here. If the result fails validation, PlanProof may resend this text once. Check AI suggestions against the source.</p>
        <aside className="mt-3 rounded bg-amber-100 p-3 text-sm">
          <strong>Use fictional, non-sensitive text only.</strong> On the free tier, Google may use inputs and responses to improve its products, and human reviewers may read them. Never send private chats or secrets. Hosted AI is limited to adult developer testing in India, the US, Canada, Australia, New Zealand, Japan, Singapore and Brazil. Elsewhere, use manual review.
          {" "}<a className="link" href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Google terms</a>
        </aside>
        <label className="demo-consent">
          <input type="checkbox" checked={adultDemo} disabled={busy}
            onChange={e=>setAdultDemo(e.target.checked)} />
          <span>I am 18 or older and testing this demo with fictional text containing no personal or sensitive data.</span>
        </label>
        <p className="my-3 text-sm">{draft.length.toLocaleString("en-US")} / 12,000 characters</p>
        <p role="status" className={error?"rv-warning":""}>{busy ? "Checking your plan…" : error}</p>
        {failed&&!busy&&<div className="recovery">
          <button className="secondary" onClick={()=>setOffline(text)}>Review original messages locally</button>
          {draft!==text&&draft.trim()&&(!localPlan(text).some(row=>row.pending||row.field==="Cancellation")?
            <button className="secondary" onClick={()=>setOffline(draft)}>Review edited text locally</button>:
            <p>Review the original to check possible conflicts or cancellations. Your edited copy stays here.</p>)}
        </div>}
        {switchEvent&&!busy&&<button className="link my-2" onClick={switchEvent}>Switch event</button>}
        <div className="footer">
          <button onClick={back}>{busy ? "Stop waiting" : "Back to input"}</button>
          <button className="primary" disabled={!adultDemo || busy || !draft.trim() || draft.length>12000} onClick={send}>
            {error ? "Retry send to Gemini" : "Send to Gemini"}
          </button>
        </div>
      </> : <>
        <button className="link mb-4" onClick={back}>Back to input</button>
        <button className="secondary w-full mb-3" onClick={()=>setOffline(text)}>Review original messages locally</button>
        <p role="status">No event found. Include the original plan and its updates.</p>
      </>}
    </section>
  </main>;
}
