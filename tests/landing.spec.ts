import { test, expect } from "@playwright/test";

test.use({ channel: "msedge", baseURL: process.env.PREVIEW_URL || "http://127.0.0.1:3150" });

for (const width of [1440, 960, 390, 320]) {
  test("landing and review at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 960 ? 600 : 900 });
    await page.goto("/");
    await page.waitForFunction(() => document.fonts.status === "loaded");
    const button = (name: string) => page.getByRole("button", { name, exact: true }).first();
    await page.screenshot({path: info.outputPath("landing-" + width + ".png"), fullPage:true});
    expect(await page.locator("h1").evaluate(h => Math.round(h.clientHeight / parseFloat(getComputedStyle(h).lineHeight)))).toBe(3);
    await button("View source").click();
    await expect(page.locator("#source")).toBeFocused();
    await button("Privacy").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await button("Try live demo").click();
    await expect(page.getByLabel("Conversation",{exact:true})).toHaveValue(/Maya/);
    await page.screenshot({path: info.outputPath("input-" + width + ".png"), fullPage:true});
    await button("Review Manually").click();
    for(const i of [0,1,2])await page.locator("#line"+i).click();
    await button("Confirm selection").click();
    await expect(page.getByRole("main")).toContainText("Room 302");
    await button("PlanProof home").click();
    await button("Get started").click();
    await expect(button("Review Manually")).toBeDisabled();
    await button("Upload chat").click();
    const file = page.locator('input[type=file]');
    await file.setInputFiles({name:"bad.csv",mimeType:"text/csv",buffer:Buffer.from("bad")});
    await expect(page.getByRole("status")).toContainText(".txt");
    await file.setInputFiles({name:"test.txt",mimeType:"text/plain",buffer:Buffer.from("Meet at noon")});
    await button("Review Manually").click();
    await button("Meet at noon").click();
    await page.getByLabel("Event",{exact:true}).fill("Meet at noon");
    await button("Confirm selection").click();
    await expect(page.getByRole("main")).toContainText("Meet at noon");
  });
}
