import { expect, test } from "@playwright/test";

// Public pages never scroll sideways on phones (Studio is checked in creator.spec.ts).
test("pages don't scroll sideways on phones", async ({ page }) => {
  for (const path of ["/", "/explore", "/search", "/login"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
