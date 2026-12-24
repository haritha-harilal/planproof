import {test,expect} from "@playwright/test";
import {verify} from "../lib/extraction";

test.use({channel:"msedge",baseURL:process.env.PREVIEW_URL || "http://127.0.0.1:3150",viewport:{width:390,height:844}});
const text = "Meet at 4 PM. Maybe 5 PM?";
const plans = verify(text,{events:[{claims:[
  {field:"Time",value:"4 PM",quote:"Meet at 4 PM.",source:1,kind:"confirmed"},
  {field:"Time",value:"5 PM",quote:"Maybe 5 PM?",source:2,kind:"uncertain"},
]}]});

test("upload, redact before sending, resolve and confirm",async ({page}) => {
  const requests:unknown[] = [];
  await page.route("**/api/analyze", route => {
    requests.push(route.request().postDataJSON());
    return route.fulfill({json:{plans}});
  });
  await page.goto("/");
  await page.getByRole("button",{name:"Get started"}).last().click();
  await page.getByText("Upload chat").click();
  await page.locator("input[type=file]").setInputFiles({name:"demo.txt",mimeType:"text/plain",buffer:Buffer.from("Remove me. "+text)});
  await page.getByText("Analyze Plan").click();
  await page.getByLabel("Text to send").fill(text);
  await expect(page.getByText(/Use fictional, non-sensitive text only/)).toBeVisible();
  expect(requests).toHaveLength(0);
  await expect(page.getByText("Send to Gemini",{exact:true})).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page.getByText("Send to Gemini",{exact:true}).click();
  const confirm = page.getByText("Confirm plan");
  await expect(confirm).toBeDisabled();
  expect(requests).toEqual([{text,consent:true,adultDemo:true}]);
  await page.getByRole("button",{name:/Show sources for Time/}).click();
  await expect(page.locator(".rv-context").getByText("Maybe 5 PM?",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Use 5 PM"}).click();
  await confirm.click();
  await expect(page.getByLabel("Start time")).toHaveValue("17:00");
  await expect(page.getByText("Chosen by you")).toBeVisible();
});

test("error, retry, no event and cancellation",async ({page}) => {
  const quote="Workshop cancelled.";
  const cancellation=verify(quote,{events:[{claims:[{field:"Cancellation",value:"cancelled",quote,source:1,kind:"confirmed"}]}]});
  let count=0;
  await page.route("**/api/analyze", route => {
    count++;
    if(count===1) return route.fulfill({status:503,json:{error:"Analysis unavailable."}});
    return route.fulfill({json:{plans:count===2?[]:cancellation}});
  });
  await page.goto("/");
  await page.getByText("Try live demo").click();
  await page.locator("#chat").fill("Thanks for sharing.");
  await page.getByText("Analyze Plan").click();
  await expect(page.getByText("Send to Gemini",{exact:true})).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page.getByText("Send to Gemini",{exact:true}).click();
  await page.getByText("Retry send to Gemini").click();
  await expect(page.getByText(/No event found/)).toBeVisible();
  await page.getByText("Back to input").click();
  await page.locator("#chat").fill(quote);
  await page.getByText("Analyze Plan").click();
  await expect(page.getByText("Send to Gemini",{exact:true})).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page.getByText("Send to Gemini",{exact:true}).click();
  await expect(page.getByText(/Cancellation detected/)).toBeVisible();
  await expect(page.getByText("Confirm plan")).toHaveCount(0);
});

test("edited sample requires consent and reaches Monday calendar",async({page})=>{
  const chat="Maya: Monday workshop, 4 PM in Room 204.\nLeo: Should we bring ID?\nMaya: Yes. Moved to 3.30 PM. Room 302 confirmed.";
  const evidence=["Maya: Monday workshop, 4 PM in Room 204.","Leo: Should we bring ID?","Maya: Yes.","Moved to 3.30 PM.","Room 302 confirmed."];
  const claims=([["Event","workshop",1],["Date","Monday",1],["Time","4 PM",1],["Location","Room 204",1],["Requirement","Yes",3],["Time","3.30 PM",4],["Location","Room 302",5]] as const).map(([field,value,source])=>({field,value,source,quote:evidence[source-1],kind:"confirmed"}));
  const result=verify(chat,{events:[{claims}]});
  let calls=0;
  await page.route("**/api/analyze",route=>{
    calls++;
    expect(route.request().postDataJSON()).toEqual({text:chat,consent:true,adultDemo:true});
    return route.fulfill({json:{plans:result}});
  });
  await page.goto("/");
  await page.getByText("Get started").last().click();
  await page.getByLabel("Load sample").selectOption({label:"Workshop reschedule"});
  await page.locator("#chat").fill(chat);
  await page.getByText("Analyze Plan",{exact:true}).click();
  expect(calls).toBe(0);
  await expect(page.getByText("Send to Gemini",{exact:true})).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page.getByText("Send to Gemini",{exact:true}).click();
  await page.getByRole("button",{name:/Show sources for Reminder/}).click();
  await expect(page.getByText("Leo: Should we bring ID?",{exact:true})).toBeVisible();
  await expect(page.getByText("Maya: Yes.",{exact:true})).toBeVisible();
  await page.getByText("Confirm plan").click();
  await expect(page.getByText("Bring ID",{exact:true})).toBeVisible();
  await expect(page.getByLabel("Start time")).toHaveValue("15:30");
  await expect(page.getByText("Monday",{exact:true})).toBeVisible();
  await expect(page.getByText("Room 302",{exact:true})).toBeVisible();
  await page.getByText("Add to Calendar").click();
  await expect(page.getByText("Google Calendar")).toHaveAttribute("href",/Room\+302/);
  const url=new URL((await page.getByText("Google Calendar").getAttribute("href"))!);
  expect(url.searchParams.get("details")).toBe("Bring ID");
  const zone=await page.getByLabel("Time zone").inputValue();
  const start=url.searchParams.get("dates")!.split("/")[0];
  const instant=new Date(start.replace(/^(....)(..)(..)T(..)(..)(..)Z$/,"$1-$2-$3T$4:$5:$6Z"));
  expect(instant.toLocaleTimeString("en-GB",{timeZone:zone,hour:"2-digit",minute:"2-digit"})).toBe("15:30");
  expect(calls).toBe(1);
});

test("invalid source responses stop after one disclosed retry",async({page})=>{
  let calls=0;
  await page.route("**/api/analyze",route=>{
    calls++;
    return route.fulfill({status:502,json:{stage:"source-value",error:"Unsupported detail"}});
  });
  await page.goto("/");
  await page.getByText("Try live demo").click();
  await page.getByText("Analyze Plan",{exact:true}).click();
  await expect(page.getByText(/may resend this text once/)).toBeVisible();
  expect(calls).toBe(0);
  await expect(page.getByText("Send to Gemini",{exact:true})).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page.getByText("Send to Gemini",{exact:true}).click();
  await expect(page.getByText("Unsupported detail")).toBeVisible();
  expect(calls).toBe(2);
});

for (const width of [320,390,1440]) test("consent wraps beside checkbox at "+width,async({page})=>{
  await page.setViewportSize({width,height:844});
  let sends=0;
  await page.route("**/api/analyze",route=>{ sends++; return route.abort(); });
  await page.goto("/");
  await page.getByText("Get started").last().click();
  await page.getByLabel("Load sample").selectOption({label:"Workshop reschedule"});
  await page.getByText("Analyze Plan",{exact:true}).click();
  const box=page.getByRole("checkbox",{name:/I am 18 or older/});
  const label=page.locator("label span").filter({hasText:"I am 18"});
  const send=page.getByRole("button",{name:"Send to Gemini"});
  await expect(box).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  const control=(await box.boundingBox())!;
  const text=(await label.boundingBox())!;
  expect(control.width).toBe(20);
  expect(control.height).toBe(20);
  expect(text.x).toBeGreaterThan(control.x+control.width);
  expect(Math.abs(text.y-control.y)).toBeLessThan(8);
  expect(text.width).toBeGreaterThan(Math.min(width*.6,500));
  expect(text.x+text.width).toBeLessThanOrEqual(width);
  expect(text.height).toBeLessThan(width<400?180:80);
  await expect(send).toBeDisabled();
  await label.click();
  await expect(send).toBeEnabled();
  await box.press("Space");
  await expect(send).toBeDisabled();
  await box.check();
  await expect(send).toBeEnabled();
  await page.getByLabel("Text to send").fill("New demo");
  await expect(box).not.toBeChecked();
  await expect(send).toBeDisabled();
  expect(sends).toBe(0);
});
