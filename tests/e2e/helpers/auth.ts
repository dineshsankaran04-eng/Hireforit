import { execFileSync } from "node:child_process";
import { expect, type Page } from "@playwright/test";

/** Local Supabase services started by `npm run db:start`. */
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

export function uniqueEmail(label: string): string {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`;
}

/** Reads the newest sign-in email for `email` from the local mail catcher and returns the 6-digit code. */
export async function readLoginCode(email: string): Promise<string> {
  for (let attempt = 0; attempt < 30; attempt++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const body = (await res.json()) as { messages?: { ID: string }[] };
    const id = body.messages?.[0]?.ID;
    if (id) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json()) as {
        Text: string;
        HTML: string;
      };
      const match = `${msg.Text}\n${msg.HTML}`.match(/\b(\d{6})\b/);
      if (match?.[1]) return match[1];
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`No login code email arrived for ${email}`);
}

/** Signs in through the real email-code flow, starting from the current page's sign-in form. */
export async function completeEmailSignIn(page: Page, email: string): Promise<void> {
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Continue with email" }).click();
  await expect(page.getByText("Enter the code")).toBeVisible();
  const code = await readLoginCode(email);
  await page.getByLabel("6-digit code").fill(code);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}

/** Runs SQL against the local database as the owner (test setup only, e.g. making an admin). */
export function sql(statement: string): string {
  return execFileSync("psql", [DB_URL, "-At", "-c", statement], { encoding: "utf8" });
}
