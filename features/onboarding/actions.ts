"use server";

import { redirect } from "next/navigation";
import { getActiveAccount } from "@/lib/auth/guards";
import { loginHref, safeNextPath } from "@/lib/auth/safe-next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/utils/action-result";
import { onboardingSchema } from "./schema";

/** Saves name, city and interests, marks onboarding done, then returns the person to where they were. */
export async function saveOnboarding(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = onboardingSchema.safeParse({
    fullName: formData.get("fullName"),
    cityId: formData.get("cityId") ?? "",
    interests: formData.getAll("interests"),
    next: formData.get("next"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Please check the form", fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const next = safeNextPath(parsed.data.next);
  const account = await getActiveAccount();
  if (!account) redirect(loginHref(`/onboarding?next=${encodeURIComponent(next)}`));

  const supabase = await createSupabaseServerClient();
  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      city_id: parsed.data.cityId || null,
      onboarded_at: new Date().toISOString(),
    })
    .eq("id", account.id);
  if (profileError) return { ok: false, error: "We couldn't save your details. Please try again." };

  // Replace interests with the new selection.
  const { error: clearError } = await supabase.from("user_interests").delete().eq("user_id", account.id);
  if (clearError) return { ok: false, error: "We couldn't save your interests. Please try again." };
  if (parsed.data.interests.length > 0) {
    const rows = [...new Set(parsed.data.interests)].map((category_id) => ({
      user_id: account.id,
      category_id,
    }));
    const { error } = await supabase.from("user_interests").insert(rows);
    if (error) return { ok: false, error: "We couldn't save your interests. Please try again." };
  }

  redirect(next);
}
