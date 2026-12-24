"use client";

import { useRef, useState } from "react";
import { ArrowRight, Calendar, Check, Clock3, ExternalLink, MapPin, X } from "lucide-react";
import Conversation from "./conversation";

export default function Home() {
  const [mode, setMode] = useState<"home" | "input" | "demo">("home");
  const [source, setSource] = useState(false);
  const info = useRef<HTMLDialogElement>(null);
  const [privacy, setPrivacy] = useState(false);
  const landing = mode === "home";
  function navigate(next: typeof mode) {
    setMode(next);
    setSource(false);
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      document.querySelector("h1")?.focus({ preventScroll: true });
    });
  }
  function explain(isPrivacy: boolean) {
    setPrivacy(isPrivacy);
    info.current?.showModal();
  }
  return <div className="shell">
    <header className={landing ? "" : "inner"}>
      <button className="brand flex items-center" onClick={() => navigate("home")} aria-label="PlanProof home">
        <svg viewBox="0 0 40 32" aria-hidden="true">
          <defs><linearGradient id="fold" x2="0" y2="1"><stop stopColor="#ac6aff"/><stop offset="1" stopColor="#5900ff"/></linearGradient></defs>
          <path fill="url(#fold)" d="M0 20 8 12 18 22 40 1V15L24 31H10Z"/>
          <path fill="#4b00d8" d="m10 31 8-9 6 9Z"/>
        </svg>PlanProof
      </button>
      <nav className="flex items-center">
        <button onClick={() => explain(false)}>{landing ? "How it works" : "Help"}</button>
        <button onClick={() => explain(true)}>Privacy</button>
        {landing && <button className="primary small" onClick={() => navigate("input")}>Get started</button>}
      </nav>
    </header>
    {landing ? <main className="hero">
      <section className="intro">
        <h1 tabIndex={-1}>Never act on an<br/><span>outdated plan</span><br/>again.</h1>
        <p>Paste a chat or upload an export. See what changed and check the original messages.</p>
        <div className="flex actions">
          <button className="primary" onClick={() => navigate("input")}>Get started</button>
          <button className="secondary" onClick={() => navigate("demo")}>Try live demo</button>
        </div>
      </section>
      <section className="example glow" aria-label="Example plan change">
        <div className="panel messages">
          {["Friday workshop, 4 PM in Room 204.", "Moved to 5 PM. Room 302 confirmed."].map((message, i) =>
            <div className="flex message" key={message}>
              <span className="avatar" aria-hidden="true">M</span>
              <div id={i ? "source" : undefined} tabIndex={i ? -1 : undefined}
                className={i ? source ? "latest active" : "latest" : ""}>
                <div className="flex justify-between"><strong>Maya</strong><small>{i ? "11:07 AM" : "10:24 AM"}</small></div>
                <p>{message}</p>
              </div>
            </div>)}
        </div>
        <div className="connector" aria-hidden="true"><Check/></div>
        <div className="panel event">
          <div className="flex items-center eventTitle">
            <div className="calendar"><Calendar/></div>
            <div><h2>Design workshop</h2><p>Friday</p></div>
          </div>
          <div className="change"><Clock3/><s>4 PM</s><ArrowRight/><strong>5 PM</strong></div>
          <div className="change"><MapPin/><s>Room 204</s><ArrowRight/><strong>Room 302</strong></div>
          <button className="link view" aria-controls="source" aria-pressed={source} onClick={() => {
            setSource(!source);
            if (!source) document.getElementById("source")?.focus();
          }}>{source ? "Hide highlight" : "View source"} <ExternalLink size={17}/></button>
        </div>
      </section>
    </main> : <Conversation demo={mode === "demo"}/>}
    <dialog ref={info} aria-labelledby="title">
      <button aria-label="Close" className="float-right" onClick={() => info.current?.close()}><X/></button>
      <h2 id="title">{privacy ? "Privacy" : "How it works"}</h2>
      {privacy ? <p>Manual review stays in this tab. Optional AI analysis sends approved text to PlanProof and Google Gemini. Use fictional, non-sensitive text only. Google may use free-tier inputs and outputs to improve products, including human review. PlanProof does not save chat text. Hosting may log request metadata. Google and Outlook calendar links share event details with the selected provider and may appear in browser history. Returning home clears your local draft.</p> :
        <ol className="list-decimal pl-5"><li>Paste text, choose a .txt file or try the sample.</li><li>Review locally or select fictional text to send to Gemini. Check each proposed detail against the original sentences.</li><li>Resolve uncertainty, confirm the details and copy your summary.</li></ol>}
    </dialog>
  </div>;
}
