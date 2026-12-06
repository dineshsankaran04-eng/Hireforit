import { expect, test } from "@playwright/test";
import { completeEmailSignIn, sql, uniqueEmail } from "./helpers/auth";

// These tests need the local Supabase stack: `npm run db:start`.

test.describe("authentication", () => {
  test("visitor opening Saved is asked to sign in, then returns after onboarding", async ({ page }) => {
    const email = uniqueEmail("customer");
    await page.goto("/saved");
    await expect(page).toHaveURL(/\/login\?next=%2Fsaved/);

    await completeEmailSignIn(page, email);

    // First sign-in: short onboarding, then back to the original page.
    await expect(page).toHaveURL(/\/onboarding\?next=%2Fsaved/);
    await page.getByLabel("What's your full name").fill("Asha Test");
    await page.getByRole("button", { name: "Photographers" }).click();
    await page.getByLabel("Your city").selectOption({ label: "Chennai" });
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page).toHaveURL(/\/saved$/);
    await expect(page.getByRole("heading", { name: "Saved", level: 1 })).toBeVisible();

    // Account page shows the saved details; sign out returns to a visitor.
    await page.goto("/account");
    await expect(page.getByRole("heading", { name: "Asha Test" })).toBeVisible();
    await expect(page.getByText("Chennai")).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login/);
  });

  test("signing out from the header account menu works", async ({ page }) => {
    await page.goto("/login");
    await completeEmailSignIn(page, uniqueEmail("menu"));
    await expect(page).toHaveURL(/\/onboarding/);
    await page.getByLabel("What's your full name").fill("Menu Test");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole("button", { name: "Account menu" }).first().click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login/);
  });

  test("a wrong code is rejected", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(uniqueEmail("wrong"));
    await page.getByRole("button", { name: "Continue with email" }).click();
    await page.getByLabel("6-digit code").fill("000000");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.getByText("That code didn't work")).toBeVisible();
  });

  test("invalid email shows a helpful error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByRole("button", { name: "Continue with email" }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
  });

  test("login ignores unsafe return addresses", async ({ page }) => {
    const email = uniqueEmail("redirect");
    await page.goto("/login?next=//evil.example.com");
    await completeEmailSignIn(page, email);
    await expect(page).toHaveURL(/\/onboarding\?next=%2F$/);
  });

  test("protected button opens the sign-in dialog for visitors", async ({ page }) => {
    await page.goto("/design-system");
    await page.getByRole("button", { name: "Protected save" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Sign in to continue" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  });
});

test.describe("roles", () => {
  test("customer becomes a creator and can open the studio", async ({ page }) => {
    const email = uniqueEmail("creator");
    await page.goto("/studio");
    await expect(page).toHaveURL(/\/login\?next=%2Fstudio/);
    await completeEmailSignIn(page, email);
    await page.getByLabel("What's your full name").fill("Ravi Test");
    await page.getByRole("button", { name: "Continue" }).click();

    // Not a creator yet: offered creator onboarding.
    await expect(page).toHaveURL(/\/onboarding\/creator$/);
    const name = `Ravi Photos ${Date.now()}`;
    await page.getByLabel("Creator or business name").fill(name);
    await expect(page.getByLabel("Profile address")).toHaveValue(/^ravi-photos-\d+$/);
    await page.getByLabel("Where do you work?").selectOption({ label: "Coimbatore" });
    await page.getByRole("button", { name: "Create my creator profile" }).click();

    await expect(page).toHaveURL(/\/studio$/);
    await expect(page.getByRole("heading", { name: `Hi, ${name}` })).toBeVisible();
    await expect(page.getByText("Draft")).toBeVisible();
  });

  test("reserved profile addresses are refused", async ({ page }) => {
    await page.goto("/onboarding/creator");
    await completeEmailSignIn(page, uniqueEmail("reserved"));
    await page.getByLabel("What's your full name").fill("Res Test");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("Creator or business name").fill("Admin");
    await page.getByLabel("Where do you work?").selectOption({ label: "Chennai" });
    await page.getByRole("button", { name: "Create my creator profile" }).click();
    await expect(page.getByText("That address isn't available.")).toBeVisible();
  });

  test("admin area is hidden from customers and open to admins", async ({ page }) => {
    const email = uniqueEmail("admin");
    await page.goto("/login");
    await completeEmailSignIn(page, email);
    await page.getByLabel("What's your full name").fill("Admin Test");
    await page.getByRole("button", { name: "Continue" }).click();

    const res = await page.goto("/admin");
    expect(res?.status()).toBe(404);

    sql(
      `update public.profiles set is_admin = true where id = (select id from auth.users where email = '${email}')`,
    );
    await page.goto("/admin/reports");
    await expect(page.getByRole("navigation", { name: "Admin" })).toBeVisible();
  });

  test("visitors get 404 for admin and a sign-in prompt for studio", async ({ page }) => {
    expect((await page.goto("/admin"))?.status()).toBe(404);
    await page.goto("/studio/portfolio");
    await expect(page).toHaveURL(/\/login\?next=%2Fstudio/);
  });
});
