import { expect, test } from "@playwright/test";

test("visitor can open the home page without signing in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Find trusted creators near you");
  await expect(page.getByRole("search").first()).toBeVisible();
});

test("primary navigation matches the screen size", async ({ page, isMobile }) => {
  await page.goto("/");
  const bottomNav = page.getByRole("navigation", { name: "Primary" });
  const topNav = page.getByRole("navigation", { name: "Main" });
  if (isMobile) {
    await expect(bottomNav).toBeVisible();
    await expect(topNav).toBeHidden();
  } else {
    await expect(bottomNav).toBeHidden();
    await expect(topNav).toBeVisible();
  }
});

test("navigating to Explore marks the tab as current", async ({ page, isMobile }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: isMobile ? "Primary" : "Main" });
  await nav.getByRole("link", { name: "Explore" }).click();
  await expect(page).toHaveURL(/\/explore$/);
  await expect(nav.getByRole("link", { name: "Explore" })).toHaveAttribute("aria-current", "page");
});

test("studio shows its section navigation", async ({ page }) => {
  await page.goto("/studio/portfolio");
  const nav = page.getByRole("navigation", { name: "Studio" });
  await expect(nav.getByRole("link", { name: "Portfolio" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("scheduled for Milestone 3")).toBeVisible();
});

test("unknown pages show a friendly 404", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("security headers are sent", async ({ request }) => {
  const res = await request.get("/");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  expect(res.headers()["x-frame-options"]).toBe("DENY");
  expect(res.headers()["x-powered-by"]).toBeUndefined();
});

test("no horizontal scrolling on the home page", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
