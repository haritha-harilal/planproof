import {test,expect} from "@playwright/test";

test.use({channel:"msedge",baseURL:process.env.PREVIEW_URL||"http://127.0.0.1:3150",viewport:{width:390,height:844}});
const sample="Maya: Tuesday workshop, 4 PM in Room 204.\nLeo: Should we bring a notebook, pen and ID?\nMaya: Yes. Moved to 5 PM. Room 405 confirmed.";
for(const suffix of ["","Maybe Room 407?","Workshop cancelled."]){
  test("recover verified input locally "+(suffix||"with paired reminder"),async({page})=>{
    let calls=0;
    await page.route("**/api/analyze",route=>{
      calls++;
      return route.fulfill({status:502,json:{error:"Could not verify.",stage:"source-value"}});
    });
    await page.goto("/");
    await page.getByText("Try live demo").click();
    await page.locator("#chat").fill(sample+(suffix?"\n"+suffix:""));
    await page.getByText("Analyze Plan").click();
    if(suffix)await page.getByLabel("Text to send").fill(sample);
    await page.getByRole("checkbox").check();
    await page.getByText("Send to Gemini",{exact:true}).click();
    await page.getByRole("button",{name:"Review original messages locally"}).press("Enter");
    await page.getByText("Choose source messages").click();
    await expect(page.locator("#line1")).toBeChecked();
    const confirm=page.getByText("Confirm plan");
    if(suffix){
      if(suffix.startsWith("Maybe"))await expect(confirm).toBeDisabled();
      else await expect(confirm).toHaveCount(0);
      if(suffix.startsWith("Maybe"))await expect(page.locator("#detail-Requirement")).toContainText("Bring a notebook, pen and ID");
      await expect(page.getByText(suffix.startsWith("Maybe")?/Room 407 is unconfirmed/:/Cancellation detected/)).toBeVisible();
    }else{
      await expect(page.locator("#detail-Requirement")).toContainText("Bring a notebook, pen and ID");
      await expect(page.locator(".local-lines").getByText(/Maya: Yes/)).toBeVisible();
      await confirm.click();
      await expect(page.getByLabel("Start time")).toHaveValue("17:00");
      await expect(page.getByText("Tuesday",{exact:true})).toBeVisible();
      await expect(page.getByText("Room 405",{exact:true})).toBeVisible();
      await page.getByText("Add to Calendar").click();
      const href=await page.getByText("Google Calendar").getAttribute("href");
      expect(new URL(href!).searchParams.get("details")).toBe("Bring a notebook, pen and ID");
    }
    expect(calls).toBe(2);
  });
}
