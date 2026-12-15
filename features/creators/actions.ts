"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "@/lib/config/zod";
import { getActiveAccount } from "@/lib/auth/guards";
import { loginHref } from "@/lib/auth/safe-next";
import { rateRules, withinRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/utils/action-result";
import { whatsappHref } from "@/lib/utils/whatsapp";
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

/**
 * Hands out a creator's phone or WhatsApp link to a signed-in person. Numbers never
 * appear in page HTML or the public API, so they can't be scraped in bulk. The database
 * function logs each reveal as a contact intent (never a booking).
 */
export async function revealContact(
  creatorId: string,
  channel: "call" | "whatsapp",
): Promise<ActionResult<{ href: string }>> {
  if (!z.uuid().safeParse(creatorId).success || !["call", "whatsapp"].includes(channel)) {
    return { ok: false, error: "This creator isn't available." };
  }
  const account = await getActiveAccount();
  if (!account) return { ok: false, error: "Please sign in to contact creators." };
  if (!(await withinRateLimit(`contact:${account.id}`, rateRules.contactRevealPerUser))) {
    return { ok: false, error: "You're going a bit fast. Please try again in a few minutes." };
  }
  const supabase = await createSupabaseServerClient();
  const [{ data: phone, error }, { data: creator }] = await Promise.all([
    supabase.rpc("reveal_creator_contact", { target: creatorId, channel }),
    supabase.from("creator_profiles").select("display_name").eq("id", creatorId).maybeSingle(),
  ]);
  if (error || !creator) return { ok: false, error: "This creator isn't available." };
  if (!phone) {
    return {
      ok: false,
      error:
        channel === "call"
          ? "This creator hasn't added a phone number."
          : "This creator hasn't added a WhatsApp number.",
    };
  }
  if (channel === "call") return { ok: true, data: { href: `tel:${phone}` } };
  return {
    ok: true,
    data: { href: whatsappHref(phone, `Hi ${creator.display_name}, I found you on HireForIt.`) },
  };
}

/** Saves or un-saves a creator for the signed-in person. */
export async function setCreatorSaved(creatorId: string, saved: boolean): Promise<ActionResult> {
  if (!z.uuid().safeParse(creatorId).success) return { ok: false, error: "This creator isn't available." };
  const account = await getActiveAccount();
  if (!account) return { ok: false, error: "Please sign in to save creators." };
  if (!(await withinRateLimit(`save:${account.id}`, rateRules.savesPerUser))) {
    return { ok: false, error: "You're going a bit fast. Please try again in a few minutes." };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = saved
    ? await supabase
        .from("saved_creators")
        .upsert(
          { user_id: account.id, creator_id: creatorId },
          { onConflict: "user_id,creator_id", ignoreDuplicates: true },
        )
    : await supabase.from("saved_creators").delete().eq("user_id", account.id).eq("creator_id", creatorId);
  if (error) {
    if (error.code === "23514") return { ok: false, error: "You can save up to 500 creators." };
    console.error("save creator failed", error.code);
    return { ok: false, error: "We couldn't update your saved creators. Please try again." };
  }
  revalidatePath("/saved");
  return { ok: true };
}
