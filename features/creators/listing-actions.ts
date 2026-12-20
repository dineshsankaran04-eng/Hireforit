"use server";

import { getActiveAccount } from "@/lib/auth/guards";
import { rateRules, withinRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/request";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/utils/action-result";
import { listingRequestSchema } from "./listing-schema";

/**
 * Sends a claim or removal request for an unclaimed listing to the admin.
 * Claims need a signed-in account (that account becomes the owner once an admin approves);
 * removals don't, so a creator never has to sign up just to be taken off.
 */
export async function requestListingChange(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = listingRequestSchema.safeParse({
    creatorId: formData.get("creatorId"),
    kind: formData.get("kind"),
    name: formData.get("name"),
    contact: formData.get("contact"),
    message: formData.get("message") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: "Please check the form", fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const d = parsed.data;
  if (d.kind === "claim") {
    const account = await getActiveAccount();
    if (!account) return { ok: false, error: "Please sign in to claim this page." };
    if (account.creator) return { ok: false, error: "Your account already has a creator profile." };
  }
  if (!(await withinRateLimit(`listing:request:${await getClientIp()}`, rateRules.listingRequestsPerIp))) {
    return { ok: false, error: "Too many requests. Please try again tomorrow." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("request_listing_change", {
    target: d.creatorId,
    kind: d.kind,
    requester_name: d.name,
    contact: d.contact,
    message: d.message,
  });
  if (error) {
    if (error.code === "P0002") return { ok: false, error: "This page has already been claimed or removed." };
    if (error.code === "23505") return { ok: false, error: "Your account already has a creator profile." };
    if (error.code === "42501") return { ok: false, error: "Please sign in to claim this page." };
    return { ok: false, error: "We couldn't send your request. Please try again." };
  }
  return {
    ok: true,
    message:
      d.kind === "claim"
        ? "Thanks. We'll check it's you and reply within 2 days. Then the page is yours to edit in Studio."
        : "Thanks. We'll take the page down within 2 days.",
  };
}
