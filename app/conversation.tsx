import {samples,splitEvents,localPlan} from "../lib/events";
import ManualReview from "./manual-review";
import EventChooser from "./event-chooser";
import { useRef, useState } from "react";
import AiReview from "./ai-review";
import { ArrowRight, CloudUpload, MessageSquare, ShieldCheck, Upload } from "lucide-react";

const sample=samples[0][1];

export default function Conversation({ demo }: { demo: boolean }) {
  const [text, setText] = useState(demo ? sample : "");
  const [event, setEvent] = useState("");
  const [upload, setUpload] = useState(false);
  const [drafts,setDrafts]=useState<Map<string,string>>(new Map());
  const [ai,setAi] = useState(false);
  const [groups,setGroups]=useState<string[]>([]);
  const [index,setIndex]=useState<number>();
  const [notice, setNotice] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const readId = useRef(0);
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
      setDrafts(new Map());setText(content);
      switchTab(false);
    } catch {
      if (id === readId.current) setNotice("Could not read the file. Try pasting the text.");
    }
  }
  function back(){
    setGroups([]);setIndex(undefined);setNotice("");
    requestAnimationFrame(()=>document.querySelector("h1")?.focus());
  }
  function reset(){setDrafts(new Map());setText("");setEvent("");setUpload(false);back();}
  function start(useAI:boolean){
    const parts=splitEvents(text);
    setGroups(parts);setIndex(parts.length===1?0:undefined);setAi(useAI);
  }
  if(groups.length){
    if(index===undefined)return <EventChooser plans={groups.map(part=>localPlan(part))} choose={setIndex} back={back}/>;
    const props={text:groups[index],reset,back,switchEvent:groups.length>1?()=>setIndex(undefined):undefined};
    return ai?<AiReview {...props} draft={drafts.get(props.text)??props.text} setDraft={value=>setDrafts(prev=>new Map(prev).set(props.text,value))}/>:<ManualReview {...props} event={groups.length===1?event.trim():undefined}/>;
  }
  return <main className="flow glow">
    <div className="steps"><span aria-current="step"><b>1</b>Input</span><i/><span><b>2</b>Review</span><i/><span><b>3</b>Confirm</span></div>
    <h1 tabIndex={-1}>Add your conversation</h1>
    <section className="panel form">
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
            <select aria-label="Load sample" className="sample-select" value="" onChange={e=>{
              const item=samples[Number(e.target.value)];
              if(item){setDrafts(new Map());setText(item[1]);setEvent("");setNotice(item[0]+" loaded. You can edit the messages.");}
            }}>
              <option value="" disabled>Load sample</option>
              {samples.map(([title],i)=><option key={title} value={i}>{title}</option>)}
            </select>
          </div>
          <textarea id="chat" rows={4} placeholder="Paste messages here, one per line" value={text} onChange={e => {setDrafts(new Map());setText(e.target.value)}}/>
          <div className="flex justify-between gap-3 text-sm">
            <span>Analyze with Gemini after consent, or review privately on this device.</span>
            <button className="link" onClick={() => {setDrafts(new Map());setText("")}}>Clear</button>
          </div>
        </>}
        <label className="block mt-4">Event (optional)
          <input placeholder="e.g. Friday workshop" value={event} onChange={e => setEvent(e.target.value)}/>
        </label>
        <div className="footer">
          <small className="flex items-center gap-2"><ShieldCheck color="#6800ff"/>Remove private details before reviewing.</small>
          <button className="primary" disabled={upload || !text.trim()} onClick={()=>start(true)}>Analyze Plan <ArrowRight/></button>
          <button className="secondary" disabled={upload || !text.trim()} onClick={()=>start(false)}>Review Manually</button>
        </div>
      <p role="status">{notice}</p>
    </section>
  </main>;
}
