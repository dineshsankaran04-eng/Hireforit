"use server";

import { redirect } from "next/navigation";
import { absoluteUrl } from "@/lib/config/site-url";
import { pathAfterSignIn } from "@/lib/auth/after-sign-in";
import { safeNextPath } from "@/lib/auth/safe-next";
import { getClientIp } from "@/lib/security/request";
import { hashForKey, rateRules, withinRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/utils/action-result";
import { codeSchema, emailSchema } from "./schema";

export type EmailStepState = ActionResult<{ email: string }>;

const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";

/** Step 1: email a 6-digit code (the email also contains a sign-in link). */
export async function sendEmailCode(_prev: EmailStepState, formData: FormData): Promise<EmailStepState> {
  const parsed = emailSchema.safeParse({ email: formData.get("email"), next: formData.get("next") });
  if (!parsed.success) {
    return { ok: false, error: "Check your email address", fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const { email } = parsed.data;
  const next = safeNextPath(parsed.data.next);

  const [ip, emailKey] = await Promise.all([getClientIp(), hashForKey(email)]);
  const [byEmail, byIp] = await Promise.all([
    withinRateLimit(`login:email:${emailKey}`, rateRules.loginPerEmail),
    withinRateLimit(`login:ip:${ip}`, rateRules.loginPerIp),
  ]);
  if (!byEmail || !byIp) return { ok: false, error: TOO_MANY };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: absoluteUrl(`/auth/callback?next=${encodeURIComponent(next)}`),
    },
  });
  if (error) {
    // Don't reveal whether an account exists; log only the error code.
    console.error("signInWithOtp failed", error.code ?? error.status);
    return {
      ok: false,
      error:
        error.status === 429 ? TOO_MANY : "We couldn't send the email right now. Please try again shortly.",
    };
  }
  return { ok: true, data: { email } };
}

/** Step 2: check the 6-digit code, then continue where the person left off. */
export async function verifyEmailCode(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = codeSchema.safeParse({
    email: formData.get("email"),
    code: formData.get("code"),
    next: formData.get("next"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Check the code", fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const { email, code } = parsed.data;
  if (!(await withinRateLimit(`verify:email:${await hashForKey(email)}`, rateRules.verifyPerEmail))) {
    return { ok: false, error: TOO_MANY };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
  if (error || !data.user) {
    return { ok: false, error: "That code didn't work. Check it or request a new one." };
  }
  redirect(await pathAfterSignIn(supabase, data.user.id, parsed.data.next ?? "/"));
}

/** Google sign-in: send the browser to Google, which returns to /auth/callback. */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  const next = safeNextPath(formData.get("next"));
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: absoluteUrl(`/auth/callback?next=${encodeURIComponent(next)}`) },
  });
  if (error || !data.url) {
    redirect(`/login?error=google&next=${encodeURIComponent(next)}`);
  }
  redirect(data.url);
}

/**
 * Ends the session and clears the auth cookies. Called through `useSignOut`, which then
 * reloads the page so every client component (header, menus) starts signed out.
 */
export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
}
