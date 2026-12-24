import {expect,it} from "vitest";
import {verifyModel} from "./extraction";
import {suggest} from "./manual";
import {answeredTask,directTask} from "./reminder";

const text="Maya: Tuesday workshop, 4 PM in Room 204.\nLeo: Should we bring a notebook, pen and ID?\nMaya: Yes. Moved to 5 PM. Room 405 confirmed.";
const lines=text.split("\n");
const base=[
  {field:"Date",value:"Tuesday",source:1,kind:"confirmed"},
  {field:"Time",value:"5 PM",source:4,kind:"confirmed"},
  {field:"Location",value:"Room 405",source:5,kind:"confirmed"}
];
function check(value:string,source:number,kind="confirmed"){
  const claims=value?[...base,{field:"Requirement",source,value,kind}]:base;
  return verifyModel(text,{events:[{claims}]})[0];
}
it("keeps both selected lines and the complete object list",()=>{
  const result=suggest(lines);
  expect(result.fields).toMatchObject({Date:"Tuesday",Time:"5 PM",Location:"Room 405",Requirement:"Bring a notebook, pen and ID"});
  expect(result.sources.Requirement).toBe(1);
  expect(result.answerSource).toBe(2);
});
it.each([["",2],["notebook",2],["Yes",3],["Bring a notebook",2],["Bring notebook, pen & ID",3],["Pack a pen and notebook",2]])("derives a literal reminder independently of %s", (value,source)=>{
  const result=check(value,source);
  const fact=result.find(r=>r.field==="Requirement")?.current;
  expect(fact?.value).toBe("bring a notebook, pen and ID");
  expect(fact?.quote).toBe(lines[1]);
  expect(fact?.answer?.quote).toBe("Maya: Yes.");
  expect(result.find(r=>r.field==="Time")?.current?.value).toBe("5 PM");
});
it("does not override conflicting claims or accept a wrong source",()=>{
  expect(check("bring",2,"conflict").find(r=>r.field==="Requirement")?.pending).toBe(true);
  expect(()=>check("bring a notebook",4)).toThrow("source-value");
  expect(()=>check("bring",100)).toThrow("source-index");
  expect(()=>verifyModel(text,{events:[{claims:[...base,{...base[1],value:"4 PM"}]}]})).toThrow("source-value");
});
it.each(["pencils, paper, and ID","a water bottle & shoes","ID and a blue folder","a student’s pass, pens and paper"])("retains %s",list=>{
  expect(answeredTask("Do I need to bring "+list+"?","Yes!")).toBe("bring "+list);
  expect(directTask("Please bring "+list+".")).toBe("bring "+list);
});
it.each([
  ["Should we bring a pen or ID?","Yes."],
  ["Should we bring a notebook, but no pen?","Yes."],
  ["Should we bring a pen and ID if needed?","Yes."],
  ["Should we bring it?","Yes."],
  ["Should we bring ID?","Yes. Only if required."],
  ["Should we bring ID?","Yes. No ID needed."],
  ["Should we bring paper, pens and ID?","Yes, except ID."],
  ["Should we bring paper?","No."],
  ["Leo: Should we bring a pen?","Leo: Yes."],
  ["Should we meet outside?","Yes."],
])("rejects ambiguous or unrelated %s / %s",(q,a)=>{
  const chat=[lines[0],q,a,"Moved to 5 PM."];
  expect(suggest(chat).fields.Requirement).toBeUndefined();
  const claims=[base[0],{field:"Requirement",source:3,value:a.split(/[.,]/)[0].replace(/^Leo: /,""),kind:"confirmed"}];
  const plan=verifyModel(chat.join("\n"),{events:[{claims}]})[0];
  expect(plan.some(r=>r.field==="Requirement")).toBe(false);
});
it("deselection cannot join unrelated lines or hide a retraction",()=>{
  expect(suggest(lines,[lines[0],lines[1],"Is this online?",lines[2]],[0,1,3]).fields.Requirement).toBeUndefined();
  expect(suggest(lines,[...lines,"Skip the notebook."],[0,1,2]).fields.Requirement).toBeUndefined();
});
it("does not infer the reminder across multiple events",()=>{
  const events=[{claims:[base[0]]},{claims:base.slice(1)}];
  expect(verifyModel(text,{events}).flat().some(r=>r.field==="Requirement")).toBe(false);
});

it("retains a grounded list alongside a later uncertain room",()=>{
  const claims=[...base,{field:"Location",value:"Room 407",source:6,kind:"uncertain"}];
  const plan=verifyModel(text+"\nMaybe Room 407?",{events:[{claims}]})[0];
  expect(plan.find(r=>r.field==="Location")?.pending).toBe(true);
  expect(plan.find(r=>r.field==="Requirement")?.current?.value).toBe("bring a notebook, pen and ID");
});
