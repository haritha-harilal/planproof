import {expect,test} from "@playwright/test";

test.use({channel:"msedge",baseURL:process.env.PREVIEW_URL||"http://127.0.0.1:3150",serviceWorkers:"block"});
for(const width of [320,640,1440])test("keyboard and border contrast at "+width,async({page})=>{
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  let submissions=0;
  await page.route("**/api/analyze",route=>{submissions++;return route.abort()});
  await page.setViewportSize({width,height:900});
  await page.goto("/");
  await button("Try live demo").press("Enter");
  const chat=page.locator("#chat");
  await expect(chat).toBeVisible();
  const contrast=await chat.evaluate(input=>{
    const color=getComputedStyle(input).borderTopColor;
    const rgb=color.match(/\d+/g)!.slice(0,3).map(x=>Number(x)/255)
      .map(x=>x<=0.04045?x/12.92:Math.pow((x+0.055)/1.055,2.4));
    return {color,background:getComputedStyle(input.closest(".panel")!).backgroundColor,
      ratio:1.05/(.05+.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2])};
  });
  console.log(width,contrast);
  expect(contrast.background).toBe("rgb(255, 255, 255)");
  expect(contrast.ratio).toBeGreaterThanOrEqual(3);
  await button("Analyze Plan").press("Enter");
  await expect(page.getByRole("heading",{name:"Choose what to share"})).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Text to send")).toBeFocused();
  await button("Back to input").press("Enter");
  await button("Review Manually").press("Enter");
  await button("Confirm plan").press("Enter");
  const trigger=button("Add to Calendar");
  await trigger.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link",{name:"Google Calendar"})).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded","false");
  await page.keyboard.press("Tab");
  await expect(button("Copy summary")).toBeFocused();
  expect(submissions).toBe(0);
});
