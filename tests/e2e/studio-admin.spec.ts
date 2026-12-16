import { expect, test } from "@playwright/test";
import { completeEmailSignIn, sql, uniqueEmail } from "./helpers/auth";

// Milestone 7: Studio analytics, account deletion and the Admin area (PRD modules 12–13).
// Needs local Supabase (`npm run db:start`) and the demo data (supabase/seed.sql).

async function signInFromLogin(page: import("@playwright/test").Page, email: string, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await completeEmailSignIn(page, email);
  await page.waitForURL((url) => url.pathname === next);
}

test.describe("studio and admin", () => {
  test.describe.configure({ timeout: 120_000 });
  test.use({ actionTimeout: 15_000 });

  // The demo accounts sign in on every run; earlier runs' sign-ins count towards the login limit.
  test.beforeAll(() => {
    sql("delete from public.rate_limits where key like 'login%';");
  });

  test("a creator sees profile views in Studio analytics", async ({ page, browser }, info) => {
    test.skip(info.project.name !== "desktop", "Shares the demo creator's numbers; run once.");
    sql(
      "delete from public.analytics_events where creator_id = (select id from public.creator_profiles where slug = 'brush-and-brick');",
    );

    // A visitor opens the profile; the view is recorded from the browser.
    const visitor = await browser.newContext();
    const visit = await visitor.newPage();
    await visit.goto("/creator/brush-and-brick");
    await expect(visit.getByRole("heading", { level: 1 })).toBeVisible();
    await expect
      .poll(() =>
        sql(
          "select count(*) from public.analytics_events a join public.creator_profiles c on c.id = a.creator_id where c.slug = 'brush-and-brick'",
        ).trim(),
      )
      .toBe("1");
    // Reloading the same day doesn't count again.
    await visit.reload();
    await visit.waitForTimeout(1500);
    await visitor.close();

    await signInFromLogin(page, "creator10@demo.test", "/studio/analytics");
    await expect(page.getByRole("heading", { name: "Analytics", level: 1 })).toBeVisible();
    const tile = page.getByText("Profile views", { exact: true }).first().locator("..");
    await expect(tile).toContainText("1");
    await expect(page.getByRole("heading", { name: "Profile views per day" })).toBeVisible();
    await page.getByRole("link", { name: "7 days" }).click();
    await expect(page).toHaveURL(/days=7/);
    await expect(page.getByRole("heading", { name: "Last 7 days" })).toBeVisible();
    await page.getByText("Show as a table").click();
    await expect(page.getByRole("table")).toBeVisible();

    // The creator's own visit doesn't count.
    await page.goto("/creator/brush-and-brick");
    await page.waitForTimeout(1500);
    expect(
      sql(
        "select count(*) from public.analytics_events a join public.creator_profiles c on c.id = a.creator_id where c.slug = 'brush-and-brick'",
      ).trim(),
    ).toBe("1");
  });

  test("an admin hides a reported experience, restores it and sees the audit log", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "Changes shared demo content; run once.");
    const title = `Admin test experience ${Date.now()}`;
    // A fresh author and experience, reported by two demo customers.
    sql(`
      with u as (
        insert into auth.users (id, email, raw_user_meta_data)
        values (gen_random_uuid(), '${uniqueEmail("author")}', '{"full_name":"Test Author"}') returning id
      ), claims as (
        select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true) from u
      )
      select 1 from claims;
      insert into public.experiences (creator_id, title, body, rating, consent_at)
      values ((select id from public.creator_profiles where slug = 'shubh-weddings'), '${title}',
              'A test experience used by the admin browser test.', 4, now());
      insert into public.reports (reporter_id, target_type, target_id, reason, details)
      select p.id, 'experience', (select id from public.experiences where title = '${title}'), 'fake', 'Looks made up'
      from public.profiles p join auth.users u on u.id = p.id
      where u.email in ('customer1@demo.test', 'customer2@demo.test');
    `);

    await signInFromLogin(page, "admin@demo.test", "/admin");
    await expect(page.getByRole("heading", { name: "Overview", level: 1 })).toBeVisible();
    await page.getByRole("link", { name: /Open reports/ }).click();

    const group = page.getByRole("listitem").filter({ hasText: title });
    await expect(group).toContainText("2 reports");
    await expect(group).toContainText("Looks made up");
    await group.getByPlaceholder("Note for the audit log (optional)").fill(`Checked: ${title}`);
    await group.getByRole("button", { name: "Hide" }).click();
    await expect(page.getByText("Done. It's in the audit log.")).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: title })).toHaveCount(0);

    await page.goto("/admin/content");
    await page
      .getByRole("navigation", { name: "Experience status" })
      .getByRole("link", { name: "Hidden" })
      .click();
    const row = page.getByRole("listitem").filter({ hasText: title });
    await expect(row).toContainText("Hidden");
    await row.getByRole("button", { name: "Restore" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: title })).toHaveCount(0);

    await page.goto("/admin/audit");
    await expect(page.getByRole("cell", { name: `Checked: ${title}` })).toBeVisible();
    await expect(page.getByRole("cell", { name: /Experience published/ }).first()).toBeVisible();

    sql(
      `delete from auth.users where id = (select author_id from public.experiences where title = '${title}');`,
    );
  });

  test("an admin finds people and edits categories", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "Changes shared reference data; run once.");
    await signInFromLogin(page, "admin@demo.test", "/admin/users");
    await page.getByRole("searchbox", { name: "Search people" }).fill("customer2@demo");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByText("1 person matching")).toBeVisible();
    await expect(page.getByText("customer2@demo.test")).toBeVisible();

    await page.goto("/admin/categories");
    const add = page.getByRole("heading", { name: "Add a city" }).locator("..");
    await add.getByLabel("Name").fill("Test City");
    await add.getByLabel("State").fill("Kerala");
    await add.getByLabel("Address").fill("Not valid");
    await add.getByRole("button", { name: "Add" }).click();
    await expect(add.getByText("Use lowercase letters")).toBeVisible();
    await expect(add.getByLabel("Name")).toHaveValue("Test City");
    const slug = `test-city-${Date.now()}`;
    await add.getByLabel("Address").fill(slug);
    await add.getByRole("button", { name: "Add" }).click();
    await expect(page.getByText("City added")).toBeVisible();
    sql(`delete from public.cities where slug = '${slug}';`);
  });

  test("non-admins don't see the admin area", async ({ page }) => {
    const response = await page.goto("/admin/reports");
    expect(response?.status()).toBe(404);
  });

  test("a person deletes their account", async ({ page }) => {
    const email = uniqueEmail("leaver");
    await page.goto("/login?next=/account");
    await completeEmailSignIn(page, email);
    await page.getByLabel("What's your full name").fill("Leaving Person");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/account$/);

    await page.getByRole("button", { name: "Delete my account" }).click();
    await page.getByLabel("Type DELETE to confirm").fill("delete it");
    await page.getByRole("button", { name: "Delete my account" }).click();
    await expect(page.getByText("Type DELETE to confirm.")).toBeVisible();
    await page.getByLabel("Type DELETE to confirm").fill("DELETE");
    await page.getByRole("button", { name: "Delete my account" }).click();
    await expect(page.getByText("Your account and everything in it has been deleted.")).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    expect(sql(`select count(*) from auth.users where email = '${email}'`).trim()).toBe("0");
  });
});
