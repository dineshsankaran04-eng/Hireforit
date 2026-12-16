import { expect, test } from "@playwright/test";
import { completeEmailSignIn, sql, uniqueEmail } from "./helpers/auth";

// PRD module 11 and journeys 5–6 on the demo data (supabase/seed.sql).
// Needs local Supabase (`npm run db:start`).

const img = (name: string) => `tests/fixtures/images/${name}`;

test.describe("community experiences", () => {
  test.describe.configure({ timeout: 120_000 });
  test.use({ actionTimeout: 15_000 });

  // Earlier runs' reports would eventually hide the demo experience used below.
  test.beforeAll(() => {
    sql(
      "delete from public.reports; update public.experiences set status = 'published', report_count = 0 where status = 'hidden';",
    );
  });

  test("a customer shares, edits and deletes an experience with photos", async ({ page }, info) => {
    // Phone and desktop runs share the database, so titles are unique per run.
    const edited = `Long-lasting bridal look ${info.project.name} ${Date.now()}`;
    await page.goto("/creator/glow-by-meera");
    const experiences = page.getByRole("region", { name: "Experiences" });
    await expect(experiences.getByRole("link", { name: /Makeup lasted all night/ }).first()).toBeVisible();
    await experiences.getByRole("link", { name: "Share your experience" }).click();

    // Visitors sign in first, then land on the form.
    await completeEmailSignIn(page, uniqueEmail("reviewer"));
    await page.getByLabel("What's your full name").fill("Meena Raghavan");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("heading", { name: "Share your experience" })).toBeVisible();

    // Validation keeps what was typed.
    await page.getByLabel("Title").fill("Stunning bridal look");
    await page.getByRole("button", { name: "Share experience" }).click();
    await expect(page.getByText("Tell people a little more")).toBeVisible();
    await expect(page.getByText("Please confirm this is your own")).toBeVisible();
    await expect(page.getByLabel("Title")).toHaveValue("Stunning bridal look");

    await page
      .getByLabel(/Your experience with Glow by Meera/)
      .fill("Meera was calm, on time and the makeup stayed perfect through a long day.");
    await page.getByLabel("Rating (optional)").selectOption("5");
    await page.getByLabel("Service (optional)").selectOption({ label: "Bridal makeup" });
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Share experience" }).click();

    await expect(page).toHaveURL(/\/experiences\/[0-9a-f-]{36}\?shared=1$/);
    await expect(page.getByText("Shared. Add photos below")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Stunning bridal look", level: 1 })).toBeVisible();
    await expect(page.getByRole("img", { name: "Rated 5 out of 5" })).toBeVisible();
    await expect(page.getByText("Shared by Meena R.")).toBeVisible();
    const url = page.url().split("?")[0]!;

    await page.locator("#experience-photo-upload").setInputFiles([img("photo-1.jpg"), img("photo-2.jpg")]);
    await expect(page.getByRole("heading", { name: "Your photos (2 of 6)" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Photos" }).getByRole("img")).toHaveCount(2);

    // Edit.
    await page.getByRole("link", { name: "Edit" }).click();
    await page.getByLabel("Title").fill(edited);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("heading", { name: edited })).toBeVisible();

    // It shows on the creator's page and on the account page.
    await page.goto("/creator/glow-by-meera");
    await expect(page.getByRole("link", { name: new RegExp(edited) })).toBeVisible();
    await page.goto("/account");
    await expect(page.getByRole("link", { name: new RegExp(edited) })).toBeVisible();

    // Delete.
    await page.goto(url);
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Confirm delete" }).click();
    await expect(page).toHaveURL(/\/account$/);
    expect((await page.goto(url))?.status()).toBe(404);
  });

  test("a customer reports an experience and a creator sees notifications", async ({ page }) => {
    await page.goto("/creator/lensbox-studios");
    await page
      .getByRole("region", { name: "Experiences" })
      .getByRole("link")
      .filter({ hasText: "Captured" })
      .first()
      .click();
    await expect(page.getByText("Customer experience")).toBeVisible();
    await page.getByRole("button", { name: "Report" }).last().click();

    // Visitors are asked to sign in.
    await expect(page.getByRole("dialog")).toContainText("Sign in to report this experience");
    await completeEmailSignIn(page, uniqueEmail("reporter"));
    await page.getByLabel("What's your full name").fill("Report Tester");
    await page.getByRole("button", { name: "Continue" }).click();

    await page.getByRole("button", { name: "Report" }).last().click();
    const dialog = page.getByRole("dialog", { name: "Report this experience" });
    await expect(dialog.getByRole("button", { name: "Send report" })).toBeDisabled();
    await dialog.getByLabel("Fake or misleading").check();
    await dialog.getByRole("button", { name: "Send report" }).click();
    await expect(page.getByText("Thanks. Our team will take a look.")).toBeVisible();

    // The tagged creator has notifications in Studio.
    await page.context().clearCookies();
    await page.goto("/studio/notifications");
    await completeEmailSignIn(page, "creator1@demo.test");
    await expect(page.getByRole("heading", { name: "Hi, Lensbox Studios" })).toBeVisible();
    await page.goto("/studio/notifications");
    await expect(page.getByRole("heading", { name: "Notifications" })).toBeVisible();
    await expect(page.getByText(/Someone shared an experience about you/).first()).toBeVisible();
    await page.goto("/studio/experiences");
    await expect(page.getByRole("link", { name: /Captured every candid moment/ }).first()).toBeVisible();
  });
});
