import { expect, test } from "@playwright/test";
import { completeEmailSignIn, uniqueEmail } from "./helpers/auth";

// PRD journeys 1, 3 and 3b on the demo data (supabase/seed.sql).
// Needs local Supabase (`npm run db:start`).

test.describe("customer discovery", () => {
  test.describe.configure({ timeout: 90_000 });
  test.use({ actionTimeout: 15_000 });

  test("a visitor searches, filters and opens a creator without signing in", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Popular creators" })).toBeVisible();
    await page.locator("#home-search").fill("wedding photographer chennai");
    await page.locator("#home-search").press("Enter");
    await expect(page).toHaveURL(/\/search\?q=wedding/);
    const results = page.getByRole("list", { name: "Search results" });
    await expect(results.getByRole("link", { name: /Lensbox Studios/ })).toBeVisible();

    // Category page with a city filter.
    await page.goto("/category/makeup-artists");
    await page.getByText("Filters", { exact: true }).click();
    await page.getByLabel("City").selectOption({ label: "Chennai" });
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page).toHaveURL(/city=chennai/);
    await expect(page.getByRole("heading", { name: "Makeup artists in Chennai" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Search results" }).getByRole("link")).not.toHaveCount(0);

    await page.goto("/creator/lensbox-studios");
    await expect(page.getByRole("heading", { name: "Lensbox Studios", level: 1 })).toBeVisible();
    // Phone numbers never reach the page.
    expect(await page.content()).not.toContain("9876543201");
  });

  test("a customer saves a creator and keeps a package plan", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await context.route("https://wa.me/**", (route) => route.fulfill({ body: "WhatsApp" }));

    await page.goto("/saved");
    await completeEmailSignIn(page, uniqueEmail("planner"));
    await page.getByLabel("What's your full name").fill("Plan Tester");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/saved$/);
    await expect(page.getByText("No saved creators yet")).toBeVisible();

    // Save.
    await page.goto("/creator/lensbox-studios");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
    await page.goto("/saved");
    await expect(
      page.getByRole("list", { name: "Saved creators" }).getByText("Lensbox Studios"),
    ).toBeVisible();

    // Plan: Essential ₹25,000 + Full day ₹12,500 + Extra hour ₹2,500.
    await page.goto("/creator/lensbox-studios");
    await page.getByRole("link", { name: "Plan this package" }).first().click();
    await expect(page.getByRole("heading", { name: "Plan your package" })).toBeVisible();
    const estimate = page.getByTestId("plan-estimate");
    await expect(estimate).toHaveText("₹25,000");
    await page.getByLabel(/Full day/).check();
    await page.getByLabel(/Extra hour/).check();
    await expect(estimate).toHaveText("₹40,000");
    await page.getByLabel("Special requirements (optional)").fill("Temple wedding, morning muhurtham");

    await page.getByRole("button", { name: "Copy plan" }).click();
    await expect(page.getByText("Plan copied")).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("Estimated price: ₹40,000");
    await expect(page.getByRole("link", { name: "My plans" }).last()).toBeVisible();

    const popup = page.waitForEvent("popup");
    await page.getByRole("button", { name: "Share plan on WhatsApp" }).click();
    const wa = await popup;
    expect(decodeURIComponent(wa.url())).toContain("Full day (+₹12,500)");
    await wa.close();

    await page.goto("/plans");
    const plans = page.getByRole("listitem").filter({ hasText: "Wedding photography" });
    await expect(plans).toHaveCount(2);
    await expect(plans.first().getByText("₹40,000")).toBeVisible();
    await expect(plans.first().getByText("Shared on WhatsApp")).toBeVisible();
    await plans.last().getByRole("button", { name: "Delete" }).click();
    await expect(plans).toHaveCount(1);
  });
});
