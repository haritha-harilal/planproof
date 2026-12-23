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
  await page.getByText("Choose text for AI").click();
  await page.getByLabel("Text to send").fill(text);
  await expect(page.getByText(/Use fictional, non-sensitive text only/)).toBeVisible();
  expect(requests).toHaveLength(0);
  await page.getByText("Send to Gemini",{exact:true}).click();
  const confirm = page.getByText("Confirm summary");
  await expect(confirm).toBeDisabled();
  expect(requests).toEqual([{text,consent:true}]);
  await page.getByText("View source 2").click();
  await expect(page.getByText("Maybe 5 PM?",{exact:true})).toBeVisible();
  await page.getByLabel("5 PM (uncertain)").check();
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
  await page.locator("#chat").fill(quote);
  await page.getByText("Choose text for AI").click();
  await page.getByText("Send to Gemini",{exact:true}).click();
  await page.getByText("Retry send to Gemini").click();
  await expect(page.getByText(/No event found/)).toBeVisible();
  await page.getByText("Back to input").click();
  await page.getByText("Choose text for AI").click();
  await page.getByText("Send to Gemini",{exact:true}).click();
  await expect(page.getByText(/Cancellation detected/)).toBeVisible();
  await expect(page.getByText("Confirm summary")).toHaveCount(0);
});
