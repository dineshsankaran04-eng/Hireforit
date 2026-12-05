"use server";

import { redirect } from "next/navigation";
import { getActiveAccount } from "@/lib/auth/guards";
import { loginHref } from "@/lib/auth/safe-next";
import { rateRules, withinRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/utils/action-result";
import { startCreatorSchema } from "./schema";

/**
 * Turns the signed-in account into a creator account by creating a draft
 * creator profile. The full profile (photo, bio, prices, portfolio) is filled
 * in Milestone 3. RLS ensures people can only create a profile for themselves.
 */
export async function startCreatorProfile(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = startCreatorSchema.safeParse({
    displayName: formData.get("displayName"),
    slug: formData.get("slug"),
    cityId: formData.get("cityId"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Please check the form", fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const account = await getActiveAccount();
  if (!account) redirect(loginHref("/onboarding/creator"));
  if (account.creator) redirect("/studio");

  if (!(await withinRateLimit(`creator:create:${account.id}`, rateRules.creatorCreatePerUser))) {
    return { ok: false, error: "Too many attempts. Please try again tomorrow." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("creator_profiles").insert({
    owner_id: account.id,
    display_name: parsed.data.displayName,
    slug: parsed.data.slug,
    city_id: parsed.data.cityId,
  });
  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        error: "Please check the form",
        fieldErrors: { slug: ["That address is taken. Try another."] },
      };
    }
    if (error.code === "23514") {
      return {
        ok: false,
        error: "Please check the form",
        fieldErrors: { slug: ["That address isn't available."] },
      };
    }
    console.error("creator profile insert failed", error.code);
    return { ok: false, error: "We couldn't create your creator profile. Please try again." };
  }
  redirect("/studio");
}
