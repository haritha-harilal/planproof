import { afterEach, expect, it, vi } from "vitest";
import { POST } from "../app/api/analyze/route";
import { sentences, verify, verifyModel } from "./extraction";

const text = "Friday at 4 PM in Room 204. Moved to 5 PM. Maybe Room 302?\nFriday at 4 PM in Room 204.";
const sources = sentences(text);
function claim(field:string,value:string,source:number,kind="confirmed") {
  return {field,value,source,kind,quote:sources[source-1]?.quote};
}
const claims = [claim("Date","Friday",1),claim("Time","4 PM",1),claim("Location","Room 204",1),
  claim("Time","5 PM",2),claim("Location","Room 302",3),claim("Time","4 PM",4)];
const data = {events:[{claims}]};
const plan = verify(text,data)[0];

it("retains the date and ignores a repeated original message",() => {
  expect(plan[0].current?.value).toBe("Friday");
  expect(plan[1].current?.value).toBe("5 PM");
  expect(plan[1].history).toHaveLength(2);
});
it("leaves uncertain locations unresolved and preserves confirmed details",() => {
  expect(plan[2].pending).toBe(true);
  expect(plan[2].current?.value).toBe("Room 204");
});
it("returns exact offsets for every quote",() => {
  for (const field of plan) for (const f of field.history) expect(text.slice(f.start,f.end)).toBe(f.quote);
});
it("keeps conflicting replacements pending",() => {
  const conflict = [claims[1],claim("Time","5 PM",2,"conflict")];
  expect(verify(text,{events:[{claims:conflict}]})[0][0]).toMatchObject({pending:true,current:{value:"4 PM"}});
});
it.each([{...claims[0],source:9},{...claims[0],value:"Tuesday"},{...claims[0],quote:"Friday"},{...claims[0],field:"unknown"}])("rejects unsupported claims",bad => {
  expect(() => verify(text,{events:[{claims:[bad]}]})).toThrow();
});
it("allows no event and separates multiple plans",() => {
  expect(verify(text,{events:[]})).toEqual([]);
  expect(verify(text,{events:[{claims:[claims[0]]},{claims:[claims[3]]}]})).toHaveLength(2);
});
it("keeps cancellations linked to the source",() => {
  const quote = "Workshop cancelled.";
  const event = {claims:[{field:"Cancellation",value:"cancelled",source:1,quote,kind:"confirmed"}]};
  expect(verify(quote,{events:[event]})[0][0].current?.quote).toBe(quote);
});

afterEach(() => {vi.unstubAllEnvs();vi.unstubAllGlobals();});
function request(body:unknown) {
  return new Request("http://localhost/api/analyze",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
}
function mockApi(output:unknown) {
  vi.stubEnv("GEMINI_API_KEY","fictional-test-only");
  const mock = vi.fn(async (_url:unknown, init:RequestInit) => {
    const sent = JSON.parse(String(init.body));
    expect(_url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
    expect(init.headers).toMatchObject({"x-goog-api-key":"fictional-test-only"});
    expect(JSON.stringify(sent)).not.toContain("fictional-test-only");
    expect(sent.generationConfig.responseMimeType).toBe("application/json");
    expect(sent.generationConfig.responseJsonSchema.properties.events.type).toBe("array");
    return Response.json({candidates:[{finishReason:"STOP",content:{parts:[{text:JSON.stringify(output)}]}}]});
  });
  vi.stubGlobal("fetch",mock);
  return mock;
}
it("runs Gemini with mocked transport and verified evidence",async () => {
  const mock = mockApi(data);
  const res = await POST(request({text,consent:true}));
  expect(mock).toHaveBeenCalledTimes(1);
  expect(await res.json()).toEqual({plans:[plan]});
});
it("never submits without consent or with oversized input", async () => {
  const mock = mockApi(data);
  for (const body of [{text},{text,consent:false},{text:"x".repeat(12001),consent:true}]) {
    expect((await POST(request(body))).status).toBe(body.text.length>12000?413:400);
  }
  expect(mock).not.toHaveBeenCalled();
});
it("handles missing configuration without network requests",async () => {
  const mock = mockApi(data);
  vi.stubEnv("GEMINI_API_KEY","");
  expect((await POST(request({text,consent:true}))).status).toBe(503);
  expect(mock).not.toHaveBeenCalled();
});
it("rejects fabricated evidence without echoing private text",async () => {
  mockApi({events:[{claims:[claim("Time","6 PM",1)]}]});
  const res = await POST(request({text,consent:true}));
  expect(res.status).toBe(502);
  expect(await res.text()).not.toContain("Room 204");
});
it("does not retry quota errors or expose provider details",async () => {
  const mock = mockApi(data);
  mock.mockResolvedValueOnce(Response.json({error:"provider detail"},{status:429}));
  const response = await POST(request({text,consent:true}));
  expect(response.status).toBe(429);
  expect(mock).toHaveBeenCalledTimes(1);
  expect(await response.text()).not.toContain("provider detail");
});
it("rejects blocked or incomplete content",async () => {
  mockApi(data).mockResolvedValueOnce(Response.json({candidates:[{finishReason:"SAFETY"}]}));
  expect((await POST(request({text,consent:true}))).status).toBe(502);
});
it.each([
  [{...claims[0],quote:"Friday"},"source-quote"],
  [{...claims[0],source:500},"source-index"],
  [{...claims[0],value:"Monday"},"source-value"],
])("distinguishes source failure stages without echoing input",async (bad,stage) => {
  mockApi({events:[{claims:[bad]}]});
  const response = await POST(request({text,consent:true}));
  expect(response.status).toBe(502);
  const body = await response.json();
  expect(body.stage).toBe(stage);
  expect(JSON.stringify(body)).not.toContain("Friday");
});
it("reports daily exhaustion without disclosing quota metadata",async () => {
  mockApi(data).mockResolvedValueOnce(Response.json({error:{details:[{quotaId:"RequestsPerDay"}]}},{status:429}));
  const response = await POST(request({text,consent:true}));
  expect(await response.json()).toMatchObject({stage:"daily"});
});
it("distinguishes a provider outage from unsupported source evidence",async () => {
  const mock = mockApi(data);
  mock.mockResolvedValueOnce(Response.json({error:"private upstream detail"},{status:503}));
  const response = await POST(request({text,consent:true}));
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({
    stage:"provider-503",error:"Gemini is temporarily unavailable. Try again later or review manually."
  });
  expect(mock).toHaveBeenCalledTimes(1);
});
it("binds dotted time to the correct source and retains adjacent affirmative evidence",()=>{
 const text="Monday workshop at 4 PM.\nShould we bring ID?\nYes. Moved to 3.30 PM.";
 const make=(value:string,source=4)=>verifyModel(text,{events:[{claims:[
   {field:"Date",source:1,value:"Monday",kind:"confirmed"},
   {field:"Time",source,value,kind:"confirmed"}
 ]}]});
 const plan=make("3:30 PM")[0];
 expect(plan.find(f=>f.field==="Time")?.current?.value).toBe("3.30 PM");
 expect(plan.find(f=>f.field==="Requirement")?.current?.answer?.source).toBe(3);
 expect(()=>make("3:30 AM")).toThrow("source-value");
 expect(()=>make("3:30 PM",1)).toThrow("source-value");
 expect(()=>make("3:30 PM",99)).toThrow("source-index");
});
it("does not accept partial room numbers",()=>{
 expect(()=>verifyModel("Room 302.",{events:[{claims:[{field:"Location",source:1,value:"Room 30",kind:"confirmed"}]}]})).toThrow();
});
it("rebinds a task cited against Yes only when the adjacent question supports it",()=>{
 const check=(q:string,a:string,value:string)=>verifyModel(q+"\n"+a,{events:[{claims:[{field:"Requirement",source:2,value,kind:"confirmed"}]}]});
 const f=check("Should we bring ID?","Yes.","bring")[0][0].current;
 expect(f?.value).toBe("bring ID");
 expect(f?.answer?.source).toBe(2);
 expect(()=>check("Should we bring ID?","Yes.","bring cash")).toThrow();
 expect(()=>check("Should we bring ID?","No.","bring")).toThrow();
 expect(()=>check("Is it Friday?","Yes.","bring")).toThrow();
});
it("retains the object of a direct reminder through location changes",()=>{
  const original={field:"Location",source:1,value:"Hall A",kind:"confirmed"};
  const updated={...original,source:3,value:"Hall B"};
  for(const value of ["Bring","ID","Bring ID",""]){
    const claims=[original,updated];
    if(value)claims.push({field:"Requirement",source:2,value,kind:"confirmed"});
    const result=verifyModel("Meet in Hall A. Bring ID. Moved to Hall B.",{events:[{claims}]})[0];
    expect(result.find(f=>f.field==="Requirement")?.current).toMatchObject({value:"Bring ID",source:2});
  }
});
it.each(["Do not bring ID.","Bring ID if needed.","Bring ID?","Bring ID or cash."])("does not infer a definite reminder from %s",quote=>{
  const claims=[{field:"Location",source:1,value:"Hall A",kind:"confirmed"}];
  expect(verifyModel("Meet in Hall A. "+quote,{events:[{claims}]})[0].some(f=>f.field==="Requirement")).toBe(false);
});
it("rejects an old time copied into a new source even if the update is also correct",()=>{
  const text="Practice at 8 AM. Moved to 10 AM.";
  const old={field:"Time",value:"8 AM",source:1,kind:"confirmed"};
  const next={...old,value:"10 AM",source:2};
  const check=(claims:typeof old[])=>verifyModel(text,{events:[{claims}]});
  expect(()=>check([old,{...old,source:2},next])).toThrow("source-value");
  expect(check([old,next])[0][0].current?.value).toBe("10 AM");
});
