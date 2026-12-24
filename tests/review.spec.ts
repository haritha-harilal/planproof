import {test,expect} from "@playwright/test";
import {verifyModel} from "../lib/extraction";

test.use({channel:"msedge",baseURL:process.env.PREVIEW_URL||"http://127.0.0.1:3150",serviceWorkers:"block"});

for(const width of [1440,390,320])for(const uncertain of [false,true]){
  const state=uncertain?"Uncertain":"Confirmed";
  test("review "+state+" "+width,async({page},info)=>{
    await page.setViewportSize({width,height:width>800?900:844});
    const chat=[
      "Maya: Design workshop Friday, 4 PM in Room 204. Bring ID.",
      "Leo: Should we meet outside?",
      "Maya: Moved to 5 PM. Same room.",
      "Leo: I think it’s Room 302 now?",
      ...uncertain?[]:["Maya: Confirmed — Room 302."],
    ].join("\n");
    const claims=[
      ["Event","Design workshop",1],["Date","Friday",1],["Time","4 PM",1],["Location","Room 204",1],
      ["Requirement","Bring ID",2],["Time","5 PM",4],["Location","Room 302",6],
      ...uncertain?[]:[["Location","Room 302",7]],
    ].map(([field,value,source])=>({field,value,source,kind:source===6?"uncertain":"confirmed"}));
    const plans=verifyModel(chat,{events:[{claims}]});
    let intercepted=0;
    await page.route("**/api/analyze",async route=>{
      intercepted++;
      expect(route.request().postDataJSON().text).toBe(chat);
      await route.fulfill({json:{plans}});
    });
    await page.goto("/");
    const button=(name:string|RegExp)=>page.getByRole("button",{name,exact:typeof name==="string"});
    await button("Try live demo").click();
    await page.locator("#chat").fill(chat);
    await button("Analyze Plan").click();
    await page.getByRole("checkbox").check();
    await button("Send to Gemini").click();
    const location=button(/Show sources for Location/);
    await location.waitFor();
    await location.focus();
    await page.keyboard.press("Enter");
    const confirm=button("Confirm plan");
    const source=page.locator(width>800?".rv-chat mark[data-latest]":".rv-context p:last-child");
    await expect(source).toContainText(uncertain?"I think":"Confirmed");
    await expect(page.locator("#detail-Time s")).toHaveText("4 PM");
    await expect(page.locator("#detail-Time strong")).toHaveText("5 PM");
    await expect(confirm).toBeEnabled({enabled:!uncertain});
    await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0)});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.mouse.move(0,0);
    await location.evaluate(el=>el.blur());
    const name="PlanProof-"+state+"-"+width+".png";
    await page.screenshot({fullPage:true,path:process.env.REVIEW_OUT?process.env.REVIEW_OUT+"/"+name:info.outputPath(name)});
    if(uncertain){
      await button("Use Room 302").press("Enter");
      await expect(confirm).toBeEnabled();
      await expect(location).toContainText("Chosen by you");
    }
    await button("Edit Reminder").click();
    await button("Leave out").click();
    await expect(page.locator("#detail-Requirement")).toContainText("Left out");
    await button("Edit Reminder").click();
    await page.getByLabel("New Reminder").fill("Bring notebook");
    await expect(confirm).toBeDisabled();
    await button("Save").click();
    await confirm.click();
    await expect(page.getByLabel("Start time")).toHaveValue("17:00");
    await expect(page.locator(".detail").filter({hasText:"Reminder"})).toContainText("Bring notebook");
    await expect(page.locator(".detail").filter({hasText:"Location"})).toContainText("Room 302");
    expect(intercepted).toBe(1);
  });
}
