import Confirmed from "./confirmed";
import { useRef, useState } from "react";
import AiReview from "./ai-review";
import { ArrowRight, CloudUpload, MessageSquare, ShieldCheck, Upload } from "lucide-react";

const sample = "Maya: Friday workshop, 4 PM in Room 204.\nLeo: Should we bring ID?\nMaya: Yes. Moved to 5 PM. Room 302 confirmed.";
const stages = ["Input", "Review", "Confirm"];
const titles = ["Add your conversation", "Review your plan", "Plan confirmed"];

export default function Conversation({ demo }: { demo: boolean }) {
  const [text, setText] = useState(demo ? sample : "");
  const [event, setEvent] = useState("");
  const [upload, setUpload] = useState(false);
  const [ai,setAi] = useState(false);
  const [step, setStep] = useState(0);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const readId = useRef(0);
  const isSample = text.trim() === sample;
  const lines = text.split(/\r?\n/).filter(line => line.trim());
  const summary = [event.trim() || (isSample ? "Design workshop" : "Plan"),
    ...(isSample && selected.includes(0) && selected.includes(2) ? ["Friday, 5 PM in Room 302", "", "Sources"] : []),
    ...lines.filter((_, i) => selected.includes(i))].join("\n");

  function advance(next: number) {
    setNotice("");
    setStep(next);
    requestAnimationFrame(() => document.querySelector("h1")?.focus());
  }
  function switchTab(next: boolean) {
    readId.current++;
    setUpload(next);
    setNotice("");
  }
  async function readFile(file?: File) {
    if (!file) return;
    const id = ++readId.current;
    if (!/\.txt$/i.test(file.name)) return setNotice("Choose a plain text file (.txt).");
    if (file.size > 100000) return setNotice("Choose a file under 100 KB.");
    try {
      const content = await file.text();
      if (id !== readId.current) return;
      if (!content.trim() || content.includes("\0")) return setNotice("Choose a nonempty plain text file.");
      setText(content);
      switchTab(false);
    } catch {
      if (id === readId.current) setNotice("Could not read the file. Try pasting the text.");
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(summary);
      setNotice("Copied to clipboard.");
    } catch {
      setNotice("Select the summary above and copy it manually.");
    }
  }
  function reset(){setText("");setEvent("");setSelected([]);setAi(false);advance(0);}
  if(step===2&&isSample&&selected.includes(0)&&selected.includes(2)) return <main className="flow glow"><Confirmed fields={{Event:event.trim()||"Design workshop",Date:"Friday",Time:"5 PM",Location:"Room 302",Requirement:"Bring ID"}} back={()=>advance(1)} reset={reset}/></main>;
  if (ai) return <AiReview reset={reset} text={text} back={() => {setAi(false);advance(0);}}/>;
  return <main className="flow glow">
    <div className="steps">{stages.map((name,i) => <span key={name} aria-current={i === step ? "step" : undefined}>
      {i > 0 && <i/>}<b>{i+1}</b>{name}</span>)}</div>
    <h1 tabIndex={-1}>{titles[step]}</h1>
    <section className="panel form">
      {step === 0 ? <>
        <div className="tabs">
          <button aria-pressed={!upload} onClick={() => switchTab(false)}><MessageSquare/>Paste or type</button>
          <button aria-pressed={upload} onClick={() => switchTab(true)}><Upload/>Upload chat</button>
        </div>
        {upload ? <div className="drop" onDragOver={e => e.preventDefault()} onDrop={e => {
          e.preventDefault();
          readFile(e.dataTransfer.files[0]);
        }}>
          <CloudUpload size={38} color="#6800ff"/>
          <strong>Drop your chat export here</strong>
          <button className="secondary" onClick={() => fileInput.current?.click()}>Choose file</button>
          <input ref={fileInput} type="file" style={{display:"none"}} accept=".txt" onChange={e => {
            readFile(e.target.files?.[0]);
            e.target.value = "";
          }}/>
          <small>Text files (.txt) up to 100 KB. Replaces the current conversation.</small>
        </div> : <>
          <div className="flex justify-between"><label htmlFor="chat">Conversation</label>
            <button className="link" onClick={() => {setText(sample);setNotice("");}}>Load sample</button>
          </div>
          <textarea id="chat" rows={4} placeholder="Paste messages here, one per line" value={text} onChange={e => setText(e.target.value)}/>
          <div className="flex justify-between gap-3 text-sm">
            <span>{isSample ? "Sample comparison ready." : "Review locally or choose text for optional AI analysis."}</span>
            <button className="link" onClick={() => setText("")}>Clear</button>
          </div>
        </>}
        <label className="block mt-4">Event (optional)
          <input placeholder="e.g. Friday workshop" value={event} onChange={e => setEvent(e.target.value)}/>
        </label>
        <div className="footer">
          <small className="flex items-center gap-2"><ShieldCheck color="#6800ff"/>Remove private details before reviewing.</small>
          <button className="secondary" disabled={upload || !text.trim()} onClick={() => {
            setSelected(isSample ? [0,2] : []);
            advance(1);
          }}>Review plan <ArrowRight/></button>
          <button className="primary" disabled={upload || !text.trim()} onClick={() => {
            setAi(true);
            requestAnimationFrame(() => document.querySelector("h1")?.focus());
          }}>Choose text for AI</button>
        </div>
      </> : step === 1 ? <>
        {isSample && <div className="mb-4">
          <h2>{event.trim() || "Design workshop"}</h2>
          <p>Friday · <s>4 PM</s> → <strong>5 PM</strong> · <s>Room 204</s> → <strong>Room 302</strong></p>
          <button className="link" onClick={() => document.getElementById("line2")?.focus()}>View source</button>
        </div>}
        <p>Choose the original messages to include in your summary.</p>
        {lines.map((line,i) => <button key={i} id={"line"+i} aria-pressed={selected.includes(i)}
          className="block w-full my-2 p-3 rounded-lg text-left bg-gray-50 aria-pressed:bg-violet-100 aria-pressed:text-violet-900"
          onClick={() => setSelected(selected.includes(i) ? selected.filter(n => n !== i) : [...selected,i])}>{line}</button>)}
        <div className="footer"><button onClick={() => advance(0)}>Edit input</button>
          <button className="primary" disabled={!selected.length} onClick={() => advance(2)}>Confirm selection</button></div>
      </> : <>
        <p className="whitespace-pre-wrap">{summary}</p>
        <div className="footer"><button onClick={() => advance(1)}>Back to review</button>
          <button className="primary" onClick={copy}>Copy summary</button></div>
      </>}
      <p role="status">{notice}</p>
    </section>
  </main>;
}
