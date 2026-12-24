import {useMemo,useState} from "react";
import {localPlan,messageLines} from "../lib/events";
import Review from "./review";

export default function ManualReview({text,event,back,reset,switchEvent,returnToAI}:{
  text:string;event?:string;back:()=>void;reset:()=>void;switchEvent?:()=>void;returnToAI?:()=>void;
}){
  const [excluded,setExcluded]=useState<number[]>([]);
  const [expanded,setExpanded]=useState(false);
  const lines=useMemo(()=>messageLines(text),[text]);
  const plan=useMemo(()=>{
    const rows=localPlan(text,excluded);
    // An omitted cancellation or conflict must not silently become an exportable answer.
    if(excluded.length){
      for(const row of localPlan(text)){
        if(row.field!=="Cancellation"&&!row.pending)continue;
        const existing=rows.findIndex(r=>r.field===row.field);
        if(existing<0)rows.push(row);
        else rows[existing]=row;
      }
    }
    return rows;
  },[text,excluded]);
  const selection=<details className="local-lines" open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}>
    <summary>Choose source messages</summary>
    <p>Changing the selection resets edits. Safety warnings remain visible.</p>
    {lines.map((line,i)=><label key={i}>
      <input type="checkbox" id={"line"+i} checked={!excluded.includes(i)}
        onChange={()=>setExcluded(excluded.includes(i)?excluded.filter(n=>n!==i):[...excluded,i])}/>
      <span>{line.quote}</span>
    </label>)}
  </details>;
  return <Review key={excluded.join(",")} plans={[plan]} index={0} text={text} back={back} reset={reset}
    manual eventName={event} selection={selection} switchEvent={switchEvent} returnToAI={returnToAI}/>;
}
