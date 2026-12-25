import {expect,it} from "vitest";
import {localPlan,splitEvents} from "./events";
import {verifyModel} from "./extraction";

const start="Training Monday at 2 PM in Hall A.";
const claim=(field:string,value:string,source:number)=>({field,value,source,kind:"confirmed"});
const base=[claim("Event","Training",1),claim("Location","Hall A",1),claim("Time","2 PM",1)];

function both(tail:string,extra:ReturnType<typeof claim>[]=[]){
  const text=start+"\n"+tail;
  const [verified]=verifyModel(text,{events:[{claims:[...base,...extra]}]});
  return [localPlan(text),verified];
}

it.each([
  ["We have not moved to Hall B.",false],
  ["We haven't moved to Hall B.",false],
  ["Hall B.",true],
  ["If it rains, we are now in Hall B.",true],
  ["Moved to Hall B unless the weather improves.",true],
])("does not promote an unsupported change in %s",(line,pending)=>{
  for(const plan of both(line,[claim("Location","Hall B",2)])){
    const room=plan.find(r=>r.field==="Location");
    expect(room?.current).toMatchObject({value:"Hall A",source:1});
    expect(room?.pending).toBe(pending);
    if(pending)expect(room?.history.at(-1)?.source).toBe(2);
  }
});

it.each(["Earlier message said we moved to 2 PM.","Old update: moved to 2 PM."])("ignores quoted history in %s",line=>{
  for(const plan of both("Moved to 3 PM.\n"+line,[claim("Time","3 PM",2),claim("Time","2 PM",3)]))
    expect(plan.find(r=>r.field==="Time")).toMatchObject({pending:false,current:{value:"3 PM",source:2}});
});

it("keeps the repeated instruction as evidence of a possible reversal",()=>{
  const tail="Moved to 3 PM.\nMoved to 7 PM.\nMoved to 3 PM.";
  for(const plan of both(tail,["3 PM","7 PM","3 PM"].map((v,i)=>claim("Time",v,i+2)))){
    const time=plan.find(r=>r.field==="Time");
    expect(time).toMatchObject({pending:true,current:{value:"7 PM"}});
    expect(time?.history.at(-1)).toMatchObject({source:4,kind:"conflict"});
  }
});

it.each(["No parking available.","No changes to the room."])("retains a reminder after %s",negative=>{
  for(const extra of [[],[claim("Requirement","Bring pencils",2)]]){
    for(const plan of both("Bring pencils.\n"+negative,extra))
      expect(plan.find(r=>r.field==="Requirement")?.current?.value).toMatch(/^bring pencils$/i);
  }
});

it.each(["Do not bring pencils.","Bring pencils only if requested.","Bring pencils.\nSkip the pencils."])("respects a restriction in %s",line=>{
  for(const plan of both(line,[claim("Requirement","pencils",2)]))
    expect(plan.some(r=>r.field==="Requirement")).toBe(false);
});

it("binds polite affirmative evidence to a literal question",()=>{
  const tail="Jo: Should we bring a ticket?\nAri: Yes, please. Moved to 7 PM.";
  for(const plan of both(tail,[claim("Time","7 PM",4)])){
    const task=plan.find(r=>r.field==="Requirement");
    expect(task?.current).toMatchObject({source:2,answer:{source:3}});
    expect(task?.current?.value).toMatch(/^bring a ticket$/i);
  }
});

it("distinguishes denial from a real or uncertain cancellation",()=>{
  for(const plan of both("Training is not cancelled.",[claim("Cancellation","cancelled",2)]))
    expect(plan.some(r=>r.field==="Cancellation")).toBe(false);
  const [alternative]=verifyModel("Training abandoned.",{events:[{claims:[claim("Cancellation","abandoned",1)]}]});
  expect(alternative[0].field).toBe("Cancellation");
  for(const line of ["Training cancelled.","Training isn't cancelled?","Training is not cancelled. Actually it is cancelled."])
    expect(localPlan(line).some(r=>r.field==="Cancellation")).toBe(true);
});

it.each([["Training","Training"],["Briefing","Picnic"]])("separates %s and %s by day and rejects cross-event evidence",(a,b)=>{
  const lines=[a+" Tuesday at 7 AM.",b+" Sunday at 11 AM."];
  const text=lines.join("\n");
  expect(splitEvents(text)).toEqual(lines);
  expect(splitEvents(text).map(s=>localPlan(s).find(r=>r.field==="Time")?.current?.value)).toEqual(["7 AM","11 AM"]);
  const wrong=[claim("Event",a,1),claim("Time","11 AM",2)];
  expect(()=>verifyModel(text,{events:[{claims:wrong},{claims:[claim("Event",b,2)]}]})).toThrow("source-event");
  expect(()=>verifyModel(text,{events:[{claims:wrong}]})).toThrow("source-event");
  expect(splitEvents(lines[0]+"\nTraining moved to Sunday at 11 AM.").length).toBe(a==="Training"?1:2);
});

it("keeps an undated cancellation visible for both same-name sessions",()=>{
  const parts=splitEvents("Training Monday at 2 PM.\nTraining Friday at 6 PM.\nTraining cancelled.");
  expect(parts).toHaveLength(2);
  for(const part of parts)expect(localPlan(part).some(r=>r.field==="Cancellation")).toBe(true);
});
