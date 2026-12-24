import {labels,suggest,type Draft} from "../lib/manual";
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
  const lines = text.split(/\r?\n/).filter(line => line.trim());
  const [edits,setEdits]=useState<Draft>({});
  const picked=lines.filter((_,i)=>selected.includes(i));
  const {fields,sources,conflicts,answerSource}=suggest(picked,lines,[...selected].sort((a,b)=>a-b));
  const cancelled=suggest(lines).cancelled;
  const details={...fields,...(event.trim()?{Event:event.trim()}:{}),...edits};
  const unresolved=Array.from(conflicts).some(k=>edits[k]===undefined);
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
  function reset(){setText("");setEvent("");setSelected([]);setAi(false);advance(0);}
  if(step===2&&!cancelled&&!unresolved) return <main className="flow glow"><Confirmed fields={details} manual={Object.keys(edits)} back={()=>advance(1)} reset={reset}/></main>;
  if (ai) return <AiReview recover={()=>{
    setAi(false);setSelected(lines.map((_,i)=>i));setEdits({});advance(1);
  }} reset={reset} text={text} back={() => {setAi(false);advance(0);}}/>;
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
            <span>Analyze with Gemini after consent, or review privately on this device.</span>
            <button className="link" onClick={() => setText("")}>Clear</button>
          </div>
        </>}
        <label className="block mt-4">Event (optional)
          <input placeholder="e.g. Friday workshop" value={event} onChange={e => setEvent(e.target.value)}/>
        </label>
        <div className="footer">
          <small className="flex items-center gap-2"><ShieldCheck color="#6800ff"/>Remove private details before reviewing.</small>
          <button className="primary" disabled={upload || !text.trim()} onClick={() => {
            setAi(true);
            requestAnimationFrame(() => document.querySelector("h1")?.focus());
          }}>Analyze Plan <ArrowRight/></button>
          <button className="secondary" disabled={upload || !text.trim()} onClick={() => {
            setSelected([]);setEdits({});advance(1);
          }}>Review Manually</button>
        </div>
      </> : <>
        <p>Select the messages that describe this event. Nothing is sent to Gemini.</p>
        {lines.map((line,i) => <button key={i} id={"line"+i} aria-pressed={selected.includes(i)}
          className="block w-full my-2 p-3 rounded-lg text-left bg-gray-50 aria-pressed:bg-violet-100 aria-pressed:text-violet-900"
          onClick={() => {setEdits({});setSelected(selected.includes(i) ? selected.filter(n => n !== i) : [...selected,i]);}}>{line}</button>)}
        {cancelled?<p role="alert">Possible cancellation detected. Check the conversation before proceeding. Export is disabled.</p>:!!picked.length&&<>
          <h2>Check event details</h2>
          <p className="text-sm">These are local suggestions. Changing selected messages resets edits. Leave unknown fields blank.</p>
          {labels.map(key=><div key={key} className="mt-3">
            <label>{key==="Requirement"?"Reminder":key}
              <input value={details[key]??""} onChange={e=>setEdits({...edits,[key]:e.target.value})}/>
            </label>
            {conflicts.has(key)&&edits[key]===undefined&&<div className="bg-amber-100 p-2">Uncertain {key.toLowerCase()}. Edit above or <button className="link" onClick={()=>setEdits({...edits,[key]:details[key]??""})}>{details[key]?"Keep current value":"Leave out"}</button></div>}
            {sources[key]!==undefined&&edits[key]===undefined&&!(key==="Event"&&event.trim())&&<small>Source: {picked[sources[key]]}{key==="Requirement"&&answerSource!==undefined&&<><br/>Reply: {picked[answerSource]}</>}</small>}
          </div>)}
        </>}
        <div className="footer"><button onClick={() => advance(0)}>Edit input</button>
          <button className="primary" disabled={!selected.length||cancelled||unresolved||!details.Event?.trim()} onClick={() => advance(2)}>Confirm selection</button></div>
      </>}
      <p role="status">{notice}</p>
    </section>
  </main>;
}
