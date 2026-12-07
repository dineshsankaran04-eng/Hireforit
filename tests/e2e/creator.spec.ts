import { expect, test, type Page } from "@playwright/test";
import { completeEmailSignIn, uniqueEmail } from "./helpers/auth";

// PRD journey 4: a person becomes a creator, builds their profile and publishes it.
// Needs local Supabase (`npm run db:start`); uploads go to a local folder (MEDIA_DRIVER=filesystem).

const img = (name: string) => `tests/fixtures/images/${name}`;

async function becomeCreator(page: Page, name: string) {
  await page.goto("/onboarding/creator");
  await completeEmailSignIn(page, uniqueEmail("studio"));
  await page.getByLabel("What's your full name").fill("Studio Test");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/onboarding\/creator$/);
  await page.getByLabel("Creator or business name").fill(name);
  await page.getByLabel("Where do you work?").selectOption({ label: "Chennai" });
  await page.getByRole("button", { name: "Create my creator profile" }).click();
  await expect(page).toHaveURL(/\/studio$/);
}

test.describe("creator studio", () => {
  test.describe.configure({ timeout: 90_000 });
  test.use({ actionTimeout: 15_000 });

  test("a creator builds a profile, publishes it, and visitors can see it", async ({ page, browser }) => {
    const name = `Lens Studio ${Date.now()}`;
    await becomeCreator(page, name);
    const publish = page.getByRole("button", { name: "Publish profile" });
    await expect(publish).toBeDisabled();

    // Profile details and photo.
    await page.goto("/studio/profile");
    // The Studio pill row scrolls on its own; the page never scrolls sideways on phones.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
    await page.locator("#avatar-upload").setInputFiles(img("avatar.png"));
    await expect(page.getByAltText("Your profile photo")).toBeVisible();
    await page.getByLabel("Intro").fill("Candid wedding and portrait photographer based in Chennai.");
    await page.getByRole("button", { name: "Photographers" }).click();
    await page.getByLabel("Specialties").fill("Candid, Pre-wedding");
    await page.getByLabel("Starting price (₹)").fill("15000");
    await page.getByLabel("WhatsApp number").fill("98765 43210");
    await page.getByLabel("Phone for calls").fill("12345");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Enter a 10-digit mobile number")).toBeVisible();
    await page.getByLabel("Phone for calls").fill("+91 98765 43210");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Profile saved")).toBeVisible();

    // Portfolio: three photos, resized in the browser.
    await page.goto("/studio/portfolio");
    await page
      .locator("#portfolio-upload")
      .setInputFiles([img("photo-1.jpg"), img("photo-2.jpg"), img("photo-3.jpg")]);
    await expect(page.getByText("3 photos added")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("list", { name: "Your portfolio" }).getByRole("listitem")).toHaveCount(3);
    await page.getByLabel("Caption for photo 1").fill("Sunset portraits");
    await page.getByLabel("Caption for photo 1").blur();
    await expect(page.getByText("Caption saved")).toBeVisible();

    // A service with a package and planner options.
    await page.goto("/studio/services/new");
    await page.getByLabel("Service name").fill("Wedding photography");
    await page.getByLabel("Starting price (₹)").fill("25000");
    await page.getByRole("button", { name: "Create service" }).click();
    await expect(page).toHaveURL(/\/studio\/services\/[0-9a-f-]{36}$/);
    await page.getByRole("button", { name: "Add package" }).click();
    await page.getByLabel("Package name").fill("Classic");
    await page.getByLabel("Package price (₹)").fill("25000");
    await page.getByLabel("What's included").fill("300 edited photos\nOnline gallery");
    await page.getByRole("button", { name: "Duration" }).click();
    await page.getByLabel("Option 1 name").fill("Half day");
    await page.getByRole("button", { name: "Duration" }).click();
    await page.getByLabel("Option 2 name").fill("Full day");
    await page.getByLabel("Option 2 extra price").fill("10000");
    await page.getByRole("button", { name: "Add-on" }).click();
    await page.getByLabel("Option 3 name").fill("Highlight reel");
    await page.getByLabel("Option 3 extra price").fill("1500");
    await page.getByRole("button", { name: "Save package" }).click();
    await expect(page.getByText("Package saved")).toBeVisible();

    // Everything in place: publish.
    await page.goto("/studio");
    await expect(page.getByRole("list", { name: "Before you publish" })).toContainText("done");
    await page.getByRole("button", { name: "Publish profile" }).click();
    await expect(page.getByText("Your profile is live")).toBeVisible();
    await expect(page.getByText("Published")).toBeVisible();

    // A visitor sees the public page, without phone numbers in the HTML.
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    const visitor = await browser.newPage();
    const res = await visitor.goto(`/creator/${slug}`);
    expect(res?.status()).toBe(200);
    await expect(visitor.getByRole("heading", { name, level: 1 })).toBeVisible();
    await expect(visitor.getByText("Starting from ₹15,000")).toBeVisible();
    await expect(visitor.getByRole("heading", { name: "Wedding photography" })).toBeVisible();
    await expect(visitor.getByText("Highlight reel")).toBeVisible();
    await expect(visitor.getByAltText("Sunset portraits")).toBeVisible();
    expect(await visitor.content()).not.toContain("9876543210");

    // Contact needs sign-in.
    await visitor.getByRole("button", { name: "WhatsApp" }).click();
    await expect(visitor.getByRole("dialog")).toBeVisible();
    await visitor.close();
  });

  test("draft profiles are hidden from visitors", async ({ page, browser }) => {
    const name = `Draft Studio ${Date.now()}`;
    await becomeCreator(page, name);
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    // The owner sees a preview…
    await page.goto(`/creator/${slug}`);
    await expect(page.getByText("Only you can see this page")).toBeVisible();
    // …visitors get a 404.
    const visitor = await browser.newPage();
    expect((await visitor.goto(`/creator/${slug}`))?.status()).toBe(404);
    await visitor.close();
  });

  test("files that aren't images are refused", async ({ page }) => {
    await becomeCreator(page, `Bad Upload ${Date.now()}`);
    await page.goto("/studio/portfolio");
    await page.locator("#portfolio-upload").setInputFiles({
      name: "evil.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("<script>alert(1)</script>"),
    });
    await expect(page.getByText("couldn't be read")).toBeVisible();
  });
});
