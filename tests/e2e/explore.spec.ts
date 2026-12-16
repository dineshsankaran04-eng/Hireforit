import { expect, test } from "@playwright/test";

// PRD module 5 on the demo data (supabase/seed.sql: 12 creators, 60 images).
// Needs local Supabase (`npm run db:start`).

test.describe("explore", () => {
  test.describe.configure({ timeout: 120_000 });
  test.use({ actionTimeout: 15_000 });

  /** The masonry layout shown at the current width (hidden layouts are for other widths). */
  const feed = (page: import("@playwright/test").Page) => page.getByRole("list", { name: "Explore" });

  test("a visitor scrolls the feed, opens an image and goes back", async ({ page }) => {
    await page.goto("/explore");
    await expect(page.getByRole("heading", { name: "Explore", level: 1 })).toBeVisible();
    await expect(feed(page).getByRole("link")).toHaveCount(24);

    // Infinite scroll loads the rest (60+ images) without repeating any.
    await expect(async () => {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(page.getByText("You've seen everything for now.")).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 60_000 });
    // Other tests may add images, so count at least the demo ones.
    const hrefs = await feed(page)
      .getByRole("link")
      .evaluateAll((links) => links.map((l) => l.getAttribute("href")));
    expect(hrefs.length).toBeGreaterThanOrEqual(60);
    expect(new Set(hrefs).size).toBe(hrefs.length);

    // Opening an image shows its detail over the feed, with its own URL.
    await page.evaluate(() => window.scrollTo(0, 0));
    // A demo creator's image: other tests may unpublish the creators they make.
    await feed(page).getByRole("link").filter({ hasText: "Lensbox Studios" }).first().click();
    await expect(page).toHaveURL(/\/explore\/[0-9a-f-]{36}$/);
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/^(Creator portfolio|Customer experience)$/)).toBeVisible();
    await expect(dialog.getByRole("link", { name: "View profile" })).toBeVisible();
    await expect(dialog.getByRole("heading", { name: /^More from / })).toBeVisible();

    // Closing returns to the feed, which kept what was loaded.
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/explore$/);
    await expect(dialog).toBeHidden();
    await expect(feed(page).getByRole("link")).toHaveCount(hrefs.length);
  });

  test("a direct visit shows the full image page and its creator", async ({ page }) => {
    await page.goto("/explore?category=mehndi-artists");
    await expect(page.getByRole("link", { name: "Mehndi artists" })).toHaveAttribute("aria-current", "page");
    // 10 portfolio photos plus customer photos from their experiences.
    await expect(feed(page).getByRole("link")).toHaveCount(18);
    const href = await feed(page).getByRole("link").first().getAttribute("href");

    await page.goto(href!);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/^(Creator portfolio|Customer experience)$/)).toBeVisible();
    await page.getByRole("link", { name: "View profile" }).click();
    await expect(page).toHaveURL(/\/creator\/(henna-tales|mehndi-by-farah)$/);
  });

  test("unknown images are not found", async ({ page }) => {
    const response = await page.goto("/explore/00000000-0000-0000-0000-000000000000");
    expect(response?.status()).toBe(404);
    const malformed = await page.goto("/explore/not-an-id");
    expect(malformed?.status()).toBe(404);
  });
});
