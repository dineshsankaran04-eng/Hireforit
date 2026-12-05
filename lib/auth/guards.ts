import "server-only";
import { notFound, redirect } from "next/navigation";
import { getCurrentAccount, type Account } from "./session";
import { loginHref } from "./safe-next";

/**
 * Page and server-action guards. One helper per rule so checks are never
 * re-implemented differently in different places (docs/SECURITY.md section 3).
 * The database enforces the same rules with RLS as a second layer.
 */

/** Signed in, not suspended. Visitors are sent to login and brought back to `next`. */
export async function requireAccount(next: string): Promise<Account> {
  const account = await getCurrentAccount();
  if (!account) redirect(loginHref(next));
  if (account.status === "suspended") redirect("/account/suspended");
  return account;
}

/** Signed in and has completed the short onboarding. */
export async function requireOnboardedAccount(next: string): Promise<Account> {
  const account = await requireAccount(next);
  if (!account.onboarded) redirect(`/onboarding?next=${encodeURIComponent(next)}`);
  return account;
}

/** Has a creator profile. Others are offered creator onboarding. */
export async function requireCreator(
  next: string,
): Promise<Account & { creator: NonNullable<Account["creator"]> }> {
  const account = await requireAccount(next);
  if (!account.creator) redirect("/onboarding/creator");
  return account as Account & { creator: NonNullable<Account["creator"]> };
}

/**
 * Admin only. Non-admins get a plain 404 so the admin area isn't advertised.
 * Admins are provisioned manually (docs/DATABASE.md section 8), never via the app.
 */
export async function requireAdmin(): Promise<Account> {
  const account = await getCurrentAccount();
  if (!account || !account.isAdmin || account.status !== "active") notFound();
  return account;
}

/** For server actions: returns the active account or null, never redirects. */
export async function getActiveAccount(): Promise<Account | null> {
  const account = await getCurrentAccount();
  if (!account || account.status !== "active") return null;
  return account;
}
