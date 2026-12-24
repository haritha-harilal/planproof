import Confirmed from "./confirmed";
import { useEffect, useRef, useState } from "react";
import type { Plan } from "../lib/extraction";

type Props = { reset:()=>void; text: string; back: () => void };

export default function AiReview({ reset, text, back }: Props) {
  const [adultDemo,setAdultDemo] = useState(false);
  const [draft,setDraft] = useState(text);
  const [plans,setPlans] = useState<Plan[]>();
  const [index,setIndex] = useState(0);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  async function send() {
    setError("");
    setBusy(true);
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
      if (!response.ok) setError(result.error || "Analysis unavailable.");
      else setPlans(result.plans);
      break;
      }
    } catch {
      setError("Connection interrupted. Retry or review manually.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="flow glow">
    <h1 tabIndex={-1}>{plans ? "Review changes" : "Choose what to share"}</h1>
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
        <label className="mt-3 flex items-center gap-2">
          <input type="checkbox" className="size-5 shrink-0" checked={adultDemo} disabled={busy}
            onChange={e=>setAdultDemo(e.target.checked)} />
          I am 18 or older and testing this demo with fictional text containing no personal or sensitive data.
        </label>
        <p className="my-3 text-sm">{draft.length.toLocaleString("en-US")} / 12,000 characters</p>
        <p role="status">{busy ? "Checking your plan…" : error}</p>
        <div className="footer">
          <button onClick={back}>{busy ? "Stop waiting" : "Back to input"}</button>
          <button className="primary" disabled={!adultDemo || busy || !draft.trim() || draft.length>12000} onClick={send}>
            {error ? "Retry send to Gemini" : "Send to Gemini"}
          </button>
        </div>
      </> : <>
        <button className="link mb-4" onClick={back}>Back to input</button>
        {!plans.length ? <p role="status">No event found. Include the original plan and its updates.</p> : <>
          {plans.length>1 && <label>Choose an event
            <select className="block p-2 border rounded w-full mb-4" value={index} onChange={e => setIndex(Number(e.target.value))}>
              {plans.map((p,i) => <option value={i} key={i}>{i+1}. {p.find(f => f.field==="Event")?.current?.value || p[0].history[0].quote}</option>)}
            </select>
          </label>}
          <Review reset={reset} key={index} plan={plans[index]} text={draft}/>
        </>}
      </>}
    </section>
  </main>;
}

function Review({ reset,plan,text }: { reset:()=>void; plan:Plan; text:string }) {
  const [choices,setChoices] = useState<Record<string,number>>({});
  const [done,setDone] = useState(false);

  const cancelled = plan.find(f => f.field==="Cancellation");
  const blocked = plan.some(f => f.pending && choices[f.field] === undefined);
  const summary = plan.flatMap(f => {
    const choice = choices[f.field];
    if (choice === -1) return [];
    const fact = choice === undefined ? f.current : f.history[choice];
    return fact ? [f.field + ": " + fact.value + (choice !== undefined ? " (your choice)" : "")] : [];
  }).join("\n");

  if(done && !blocked && !cancelled){
    const fields=Object.fromEntries(plan.flatMap(f=>{
      const choice=choices[f.field];
      const fact=choice===undefined?f.current:f.history[choice];
      return fact?[[f.field,fact.answer?fact.value.replace(/^b/,"B"):fact.value]]:[];
    }));
    return <Confirmed fields={fields} manual={Object.keys(choices)} back={()=>setDone(false)} reset={reset}/>;
  }
  return <>
    {cancelled && <p role="alert" className="rounded bg-amber-100 p-3">Cancellation detected. Check the original wording before acting. Confirmation is disabled.</p>}
    <p>Check what changed before creating your calendar entry. Confirmed details are already selected. Open a source only if you want to check it.</p>
    {plan.map(({field,current,pending,history}) => {
      const previous = history.filter(h => h.kind === "confirmed" && h.source !== current?.source).at(-1);
      return <fieldset key={field} className="border-t border-gray-200 pt-2 mt-5">
        <legend>{field}</legend>
        {previous && previous.value !== current?.value && <s className="mr-3 text-gray-500">{previous.value}</s>}
        <strong>{current?.value || "No confirmed value"}</strong>
        {pending && <p className="bg-amber-100 p-2 rounded my-2">Uncertain or conflicting update. Check the options below.</p>}
        {history.map((fact,i) => <div key={i} className="my-2">
          {!cancelled && <label className="flex items-center gap-2">
            <input className="!w-auto" type="radio" name={field} checked={choices[field]===undefined ? !pending && fact.source===current?.source && fact.value===current.value && fact.kind==="confirmed" : choices[field]===i}
              onChange={() => setChoices({...choices,[field]:i})}/>
            {fact.value} ({fact.kind})
          </label>}
          <details><summary className="link cursor-pointer">View source {fact.source}</summary>
            <blockquote className="whitespace-pre-wrap p-3 bg-violet-50">{text.slice(fact.start,fact.end)}</blockquote>
            {fact.answer&&<blockquote className="whitespace-pre-wrap p-3 bg-violet-50">{text.slice(fact.answer.start,fact.answer.end)}</blockquote>}
          </details>
        </div>)}
        {!cancelled && <label className="flex items-center gap-2"><input type="radio" className="!w-auto" name={field} checked={choices[field]===-1} onChange={() => setChoices({...choices,[field]:-1})}/>Leave out</label>}
      </fieldset>;
    })}
    {!cancelled && <div className="footer">
      <span>{blocked ? "Resolve highlighted details first." : "Review before confirming."}</span>
      <button className="primary" disabled={blocked || !summary} onClick={() => setDone(true)}>Confirm summary</button>
    </div>}
  </>;
}
