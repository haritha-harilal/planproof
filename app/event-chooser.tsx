import {useEffect,useRef,useState} from "react";
import {ArrowRight,CalendarDays} from "lucide-react";
import type {Plan} from "../lib/extraction";
import {describe} from "../lib/events";

export default function EventChooser({plans,choose,back}:{plans:Plan[];choose:(i:number)=>void;back:()=>void}){
  const [picked,setPicked]=useState(0);
  const head=useRef<HTMLHeadingElement>(null);
  useEffect(()=>head.current?.focus(),[]);
  return <main className="flow glow picker">
    <div className="steps"><span aria-current="step"><b>1</b>Input</span><i/><span><b>2</b>Review</span><i/><span><b>3</b>Confirm</span></div>
    <h1 ref={head} tabIndex={-1}>Which event should we review?</h1>
    <section className="panel">
      <fieldset><legend>Choose one event to continue.</legend>
        {plans.map((plan,i)=>{
          const {name,details}=describe(plan);
          return <label key={i}><input type="radio" name="event" checked={picked===i} onChange={()=>setPicked(i)}/>
            <CalendarDays/><span><strong>{name}</strong>{details}</span></label>;
        })}
      </fieldset>
      <div className="rv-actions"><button onClick={back}>Edit conversation</button>
        <button className="primary" onClick={()=>choose(picked)}>Review selected event <ArrowRight/></button></div>
    </section>
  </main>;
}
