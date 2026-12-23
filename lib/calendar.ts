import { Temporal } from "@js-temporal/polyfill";

export function minutes(raw="") {
  const m = raw.trim().match(/^(?:(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h))?\s*(?:(\d+)\s*(?:minutes?|mins?|m))?$/i);
  return m ? Number(m[1]||0)*60+Number(m[2]||0) : 0;
}
export function clock(raw="") {
  const m=raw.trim().match(/^(\d{1,2})(?::([0-5]\d))?\s*([ap]m)?$/i);
  if(!m || (!m[3] && !m[2]) || (m[3] ? +m[1]<1 || +m[1]>12 : +m[1]>23)) return "";
  const h=m[3]?+m[1]%12+(/^p/i.test(m[3])?12:0):+m[1];
  return String(h).padStart(2,"0")+":"+(m[2]||"00");
}
export function schedule(date:string,time:string,zone:string,duration:number) {
  if(!zone||!time||!date||!Number.isSafeInteger(duration)||duration<=0) return;
  try {
    const start=Temporal.PlainDateTime.from(date+"T"+time).toZonedDateTime(zone,{disambiguation:"reject"});
    const end=start.add({minutes:duration});
    if(start.year<1||end.year>9999)return;
    return {start:new Date(start.epochMilliseconds),end:new Date(end.epochMilliseconds)};
  } catch { return; }
}
export type Entry={title:string;location:string;note:string;start:Date;end:Date};
const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
export function links(e:Entry){
  return {
    google:"https://calendar.google.com/calendar/render?"+new URLSearchParams({
      action:"TEMPLATE",text:e.title,dates:stamp(e.start)+"/"+stamp(e.end),location:e.location,details:e.note
    }),
    outlook:"https://outlook.live.com/calendar/0/deeplink/compose?"+new URLSearchParams({
      path:"/calendar/action/compose",rru:"addevent",subject:e.title,startdt:e.start.toISOString(),enddt:e.end.toISOString(),
      location:e.location,body:e.note
    })
  };
}
const escapeText=(s:string)=>s.replace(/\\/g,"\\\\").replace(/\r\n?|\n/g,"\\n").replace(/[,;]/g,"\\$&");
function fold(s:string) {
  const encoder=new TextEncoder();
  let result="",size=0;
  for(const char of s){
    const n=encoder.encode(char).length;
    if(size+n>75){result+="\r\n ";size=1;}
    result+=char; size+=n;
  }
  return result;
}
export function ics(e:Entry,id:string){
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//PlanProof//Calendar//EN","BEGIN:VEVENT",
    "UID:"+id+"@planproof.local","DTSTAMP:"+stamp(new Date()),"DTSTART:"+stamp(e.start),"DTEND:"+stamp(e.end),
    "SUMMARY:"+escapeText(e.title),"LOCATION:"+escapeText(e.location),"DESCRIPTION:"+escapeText(e.note),
    "END:VEVENT","END:VCALENDAR"].map(fold).join("\r\n")+"\r\n";
}
