import Review from "./review";
import { useEffect, useRef, useState } from "react";
import type { Plan } from "../lib/extraction";

type Props = { recover:()=>void; reset:()=>void; text: string; back: () => void };

export default function AiReview({ recover, reset, text, back }: Props) {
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

  if (plans?.length) return <Review key={index} plans={plans} index={index} select={setIndex}
    text={draft} reset={reset} back={back}/>;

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
        <label className="demo-consent">
          <input type="checkbox" checked={adultDemo} disabled={busy}
            onChange={e=>setAdultDemo(e.target.checked)} />
          <span>I am 18 or older and testing this demo with fictional text containing no personal or sensitive data.</span>
        </label>
        <p className="my-3 text-sm">{draft.length.toLocaleString("en-US")} / 12,000 characters</p>
        <p role="status">{busy ? "Checking your plan…" : error}</p>
        {error&&!busy&&<button className="link my-2" onClick={recover}>Review original messages locally</button>}
        <div className="footer">
          <button onClick={back}>{busy ? "Stop waiting" : "Back to input"}</button>
          <button className="primary" disabled={!adultDemo || busy || !draft.trim() || draft.length>12000} onClick={send}>
            {error ? "Retry send to Gemini" : "Send to Gemini"}
          </button>
        </div>
      </> : <>
        <button className="link mb-4" onClick={back}>Back to input</button>
        <p role="status">No event found. Include the original plan and its updates.</p>
      </>}
    </section>
  </main>;
}
