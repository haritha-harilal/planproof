import {test,expect,type Page} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {samples,localPlan} from "../lib/events";
import {verifyModel} from "../lib/extraction";
test.use({channel:"msedge",baseURL:process.env.PREVIEW_URL||"http://127.0.0.1:3150",serviceWorkers:"block"});
const button=(p:Page,name:string)=>p.getByRole("button",{name,exact:true});
async function capture(p:Page,name:string){
  await p.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0)});
  await p.mouse.move(0,0);
  if(process.env.REVIEW_OUT)await p.screenshot({path:process.env.REVIEW_OUT+"/PlanProof-"+name+".png",fullPage:true});
}
async function input(p:Page,width:number){
  await p.setViewportSize({width,height:900});
  await p.goto("/");
  await button(p,"Get started").last().click();
}
async function consent(p:Page){
  await p.getByRole("checkbox").check();
  await button(p,"Send to Gemini").click();
}
for(const width of [1440,390])for(const ai of [false,true])test("unanswered "+width+" "+ai,async({page:p})=>{
  let calls=0;
  await p.route("**/api/analyze",route=>{
    calls++;
    const claims=[["Event","workshop",1],["Date","Friday",1],["Time","4 PM",1],["Location","Room 204",1],["Time","5 PM",3],["Location","Room 302",4]].map(([field,value,source])=>({field,value,source,kind:"confirmed"}));
    return route.fulfill({json:{plans:verifyModel(samples[1][1],{events:[{claims}]})}});
  });
  await input(p,width);
  await expect(p.getByLabel("Load sample").locator("option")).toHaveCount(8);
  await p.getByLabel("Load sample").selectOption({label:"Unanswered requirements"});
  await expect(p.locator("#chat")).toHaveValue(samples[1][1]);
  await button(p,ai?"Analyze Plan":"Review Manually").click();
  if(ai)await consent(p);
  const confirm=button(p,"Confirm plan");
  await expect(confirm).toBeDisabled();
  await expect(p.locator("#detail-Requirement")).toContainText("Bring ID");
  await expect(p.locator(width===390?".rv-context":".rv-chat mark")).toContainText("Should we bring ID?");
  await capture(p,"unanswered-"+(ai?"AI":"manual")+"-"+width);
  await button(p,"Include reminder").press("Enter");
  await confirm.click();
  await expect(p.getByLabel("Start time")).toHaveValue("17:00");
  await expect(p.locator(".detail").filter({hasText:"Reminder"})).toContainText("Bring ID Chosen by you");
  await button(p,"Add to Calendar").click();
  const google=p.getByText("Google Calendar");
  expect(new URL((await google.getAttribute("href"))!).searchParams.get("details")).toBe("Bring ID");
  await p.getByText(/Back to review/).click();
  await button(p,"Edit Reminder").click();
  await button(p,"Leave out").click();
  await confirm.click();
  await button(p,"Add to Calendar").click();
  expect(new URL((await google.getAttribute("href"))!).searchParams.get("details")).toBe("");
  expect(new URL((await p.getByText("Outlook Calendar").getAttribute("href"))!).searchParams.get("body")).toBe("");
  const download=p.waitForEvent("download");await button(p,"Download .ics file").click();
  expect(await readFile(await (await download).path(),"utf8")).not.toContain("Bring ID");
  expect(calls).toBe(ai?1:0);
});
for(const ai of [true,false])test("multiple events from file "+ai,async({page:p})=>{
  let calls=0;
  await p.route("**/api/analyze",route=>{
    calls++;
    const text=route.request().postDataJSON().text;
    expect(text).not.toContain("workshop");
    return route.fulfill({json:{plans:[localPlan(text)]}});
  });
  await input(p,ai?390:1440);
  await button(p,"Upload chat").click();
  await p.locator("input[type=file]").setInputFiles({name:"fictional.txt",mimeType:"text/plain",buffer:Buffer.from(samples[6][1])});
  await button(p,ai?"Analyze Plan":"Review Manually").click();
  await p.getByRole("radio").last().check();
  await capture(p,"events-"+(ai?"mobile":"desktop"));
  await button(p,"Review selected event").click();
  if(ai)await consent(p);
  await expect(p.locator("#detail-Event")).toContainText(/team lunch/i);
  await expect(p.locator(".rv-chat")).not.toContainText("workshop");
  await button(p,"Switch event").click();
  await p.getByRole("radio").first().check();
  await button(p,"Review selected event").click();
  if(ai)await expect(p.getByLabel("Text to send")).not.toHaveValue(/lunch/);
  else await expect(p.locator(".rv-chat")).not.toContainText("lunch");
  expect(calls).toBe(ai?1:0);
});
test("past date requires acknowledgement and resets on time zone change",async({page:p})=>{
  await input(p,390);
  await p.locator("#chat").fill("Maya: Workshop Monday 2020-01-06 at 4 PM in Room 204.");
  await button(p,"Review Manually").click();
  await button(p,"Confirm plan").click();
  await expect(p.getByLabel("Exact date")).toHaveValue("2020-01-06");
  const add=button(p,"Add to Calendar");
  await expect(add).toBeDisabled();
  await capture(p,"past-event");
  await p.getByRole("checkbox").check();
  await expect(add).toBeEnabled();
  await p.getByLabel("Time zone").selectOption("Asia/Tokyo");
  await expect(add).toBeDisabled();
  await p.getByLabel("Exact date").fill("2090-01-05");
  await expect(add).toBeEnabled();
});
test("failure keeps original and edited copy offline without resending",async({page:p})=>{
  let calls=0;
  await p.route("**/api/analyze",route=>{calls++;return route.fulfill({status:503,json:{error:"Service unavailable."}})});
  await input(p,390);
  await p.getByLabel("Load sample").selectOption("0");
  await button(p,"Analyze Plan").click();
  const draft=samples[0][1].replace("Friday","Monday");
  await p.getByLabel("Text to send").fill(draft);
  await consent(p);
  await button(p,"Review edited text locally").waitFor();
  await capture(p,"recovery");
  await button(p,"Review edited text locally").click();
  await expect(p.locator("#detail-Date")).toContainText("Monday");
  await button(p,"Back to edited text").click();
  await expect(p.getByLabel("Text to send")).toHaveValue(draft);
  await button(p,"Review original messages locally").click();
  await expect(p.locator("#detail-Date")).toContainText("Friday");
  expect(calls).toBe(1);
});

test("a page left open blocks export as soon as the event begins",async({page:p})=>{
  await p.clock.install({time:new Date("2032-06-07T10:59:00Z")});
  await input(p,1440);
  await p.locator("#chat").fill("Workshop 2032-06-07 at 11 AM UTC.");
  await button(p,"Review Manually").click();
  await button(p,"Confirm plan").click();
  await expect(p.getByLabel("Time zone")).toHaveValue("UTC");
  await button(p,"Add to Calendar").click();
  await expect(p.getByText("Google Calendar")).toBeVisible();
  await p.clock.fastForward(65000);
  await expect(button(p,"Add to Calendar")).toBeDisabled();
  await expect(p.getByText("Google Calendar")).toHaveCount(0);
  await expect(p.getByRole("main").getByRole("alert")).toContainText("past");
});
test("Gemini event chooser isolates messages without resubmission",async({page:p})=>{
  // Explicit day/time headings now split locally, before the consent step.
  const text="Maya: Demo after the break.\nLeo: Brunch after the keynote.";
  const plans=verifyModel(text,{events:["Demo","Brunch"].map((value,i)=>({claims:[{field:"Event",value,source:i+1,kind:"confirmed"}]}))});
  let calls=0;
  await p.route("**/api/analyze",route=>{calls++;return route.fulfill({json:{plans}})});
  await input(p,1440);
  await p.locator("#chat").fill(text);
  await button(p,"Analyze Plan").click();
  await consent(p);
  await button(p,"Review selected event").click();
  await expect(p.locator(".rv-chat")).not.toContainText("Brunch");
  await button(p,"Switch event").click();
  await p.getByRole("radio").last().check();
  await button(p,"Review selected event").click();
  await expect(p.locator(".rv-chat")).not.toContainText("Demo");
  expect(calls).toBe(1);
});

test("recognizes unfamiliar scheduled headings before sharing a single event",async({page:p})=>{
  await input(p,390);
  await p.locator("#chat").fill("Maya: Demo Friday 4 PM.\nLeo: Brunch Sunday 2 PM.");
  await button(p,"Analyze Plan").click();
  await expect(p.getByRole("radio")).toHaveCount(2);
  await button(p,"Review selected event").click();
  await expect(p.getByLabel("Text to send")).toHaveValue("Maya: Demo Friday 4 PM.");
  await button(p,"Switch event").click();
  await p.getByRole("radio").last().check();
  await button(p,"Review selected event").click();
  await expect(p.getByLabel("Text to send")).toHaveValue("Leo: Brunch Sunday 2 PM.");
});

test("an edited successful response cannot hide a local cancellation",async({page:p})=>{
  const edited="Maya: Workshop Friday at 4 PM in Room 204.";
  const original=edited+"\nJo: Workshop cancelled.";
  const requests:unknown[]=[];
  await p.route("**/api/analyze",route=>{
    requests.push(route.request().postDataJSON());
    return route.fulfill({json:{plans:[localPlan(edited)]}});
  });
  await input(p,390);
  await p.locator("#chat").fill(original);
  await button(p,"Analyze Plan").click();
  await p.getByLabel("Text to send").fill(edited);
  await consent(p);
  await expect(p.getByText(/original messages mention a possible cancellation/i)).toBeVisible();
  await expect(button(p,"Confirm plan")).toHaveCount(0);
  await expect(button(p,"Review edited text locally")).toHaveCount(0);
  await button(p,"Review original messages locally").click();
  await expect(p.getByText(/Cancellation detected/)).toBeVisible();
  await expect(button(p,"Confirm plan")).toHaveCount(0);
  await expect(button(p,"Add to Calendar")).toHaveCount(0);
  expect(requests).toEqual([{text:edited,consent:true,adultDemo:true}]);
});

test("denials and stale text do not enter the calendar",async({page:p})=>{
  await input(p,1440);
  await p.locator("#chat").fill(["Maya: Workshop Friday at 4 PM in Room 204.","Moved to 5 PM.",
    "Earlier message said we moved to 4 PM.","We have not moved to Room 302.","Workshop is not cancelled."].join("\n"));
  await button(p,"Review Manually").click();
  await button(p,"Confirm plan").click();
  await expect(p.getByLabel("Start time")).toHaveValue("17:00");
  await button(p,"Add to Calendar").click();
  for(const provider of ["Google Calendar","Outlook Calendar"]){
    const href=await p.getByText(provider).getAttribute("href");
    expect(new URL(href!).searchParams.get("location")).toBe("Room 204");
  }
});
