import {it,expect} from "vitest";
import {samples,splitEvents,localPlan} from "./events";
import {verifyModel} from "./extraction";
const text=samples[1][1];
const claims=[
  {field:"Event",value:"workshop",source:1,kind:"confirmed"},
  {field:"Date",value:"Friday",source:1,kind:"confirmed"},
  {field:"Time",value:"5 PM",source:3,kind:"confirmed"},
  {field:"Location",value:"Room 302",source:4,kind:"confirmed"},
];
it.each(["omitted","uncertain","confirmed"])("keeps unanswered question unconfirmed if the model says %s",kind=>{
  const extra=kind==="omitted"?[]:[{field:"Requirement",value:"ID",source:2,kind}];
  const plan=verifyModel(text,{events:[{claims:[...claims,...extra]}]})[0];
  for(const result of [plan,localPlan(text)]){
    const row=result.find(r=>r.field==="Requirement")!;
    expect(row.pending).toBe(true);
    expect(row.current).toBeUndefined();
    expect(row.history[0].value.toLowerCase()).toBe("bring id");
    expect(row.history[0].quote).toBe("Leo: Should we bring ID?");
    expect(result.find(r=>r.field==="Time")?.current?.value).toBe("5 PM");
    expect(result.find(r=>r.field==="Location")?.current?.value).toBe("Room 302");
  }
});
it.each(["Yes.","No."])("respects %s replies",answer=>{
  const chat=text.replace("Moved",answer+" Moved");
  const ai=verifyModel(chat,{events:[{claims:claims.map(c=>c.source>1?{...c,source:c.source+1}:c)}]})[0];
  for(const plan of [localPlan(chat),ai]){
    const row=plan.find(r=>r.field==="Requirement");
    if(answer==="Yes.")expect(row?.current?.answer?.quote).toContain("Yes.");
    else expect(row).toBeUndefined();
  }
});
it("keeps all sample scenarios distinct",()=>{
  expect(samples.map(s=>splitEvents(s[1]).length)).toEqual([1,1,1,1,1,1,2]);
  const plans=samples.map(s=>localPlan(s[1]));
  expect(plans[2].find(r=>r.field==="Location")?.current?.value).toBe("Building B");
  expect(plans[3].find(r=>r.field==="Date")?.current?.value).toBe("Sunday");
  expect(plans[4].some(r=>r.field==="Cancellation")).toBe(true);
  expect(plans[5].find(r=>r.field==="Location")?.pending).toBe(true);
});
it("separates interleaved export messages and ignores export timestamps",()=>{
  const chat=["[11/12/2026, 09:44] Maya: Design workshop Friday 4 PM.","[11/12/2026, 09:45] Leo: Team lunch Saturday 1 PM.","[11/12/2026, 09:46] Maya: Workshop cancelled."].join("\r\n");
  const [a,b]=splitEvents(chat);
  expect(a).not.toContain("lunch");
  expect(b).not.toContain("workshop");
  expect(localPlan(a).some(r=>r.field==="Cancellation")).toBe(true);
  expect(localPlan(b).find(r=>r.field==="Time")?.current?.value).toBe("1 PM");
});
it("prefers calendar dates over weekdays",()=>{
  expect(localPlan("Workshop Monday 2020-01-06 at 10 AM.")[1].current?.value).toBe("2020-01-06");
});
