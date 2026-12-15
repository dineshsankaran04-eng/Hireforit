"use server";

import { revalidatePath } from "next/cache";
import { z } from "@/lib/config/zod";
import { getActiveAccount } from "@/lib/auth/guards";
import { absoluteUrl } from "@/lib/config/site-url";
import { rateRules, withinRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/utils/action-result";
import { whatsappHref } from "@/lib/utils/whatsapp";
import { planText, servicePath, summaryFromSnapshot, type PlanSnapshot } from "./estimate";
import { planNextSteps, planSchema, type PlanInput, type PlanNextStep } from "./schema";

type PlanOutcome = { planId: string; total: number; href?: string };

/** Friendly messages written by the saved_plans_prepare trigger; anything else stays generic (audit L3). */
const PLAN_TRIGGER_MESSAGES: Record<string, string> = {
  "You can keep up to 100 plans. Delete an old plan first.":
    "You can keep up to 100 plans. Delete an old plan first.",
  "Event date is in the past": "Pick an event date from today onwards.",
  "Some options are not part of this package": "Some options changed. Please reload the page and try again.",
  "Pick one duration": "Pick one duration.",
};

function planErrorMessage(code: string | undefined, message: string | undefined): string {
  if (code === "P0002") return "This package is no longer available.";
  if ((code === "23514" || code === "22023") && message && PLAN_TRIGGER_MESSAGES[message]) {
    return PLAN_TRIGGER_MESSAGES[message];
  }
  return "We couldn't save your plan. Please try again.";
}

/**
 * Saves a plan to My plans, then optionally opens WhatsApp with the plan or calls
 * the creator. The estimate comes back from the database; nothing here trusts a price.
 */
export async function submitPlan(input: PlanInput, next: PlanNextStep): Promise<ActionResult<PlanOutcome>> {
  const parsed = planSchema.safeParse(input);
  if (!parsed.success || !planNextSteps.includes(next)) {
    return {
      ok: false,
      error: parsed.success
        ? "Please try again."
        : (parsed.error.issues[0]?.message ?? "Please check your plan."),
    };
  }
  const account = await getActiveAccount();
  if (!account) return { ok: false, error: "Please sign in to save a plan." };
  if (!(await withinRateLimit(`plan:${account.id}`, rateRules.plansPerUser))) {
    return { ok: false, error: "You're going a bit fast. Please try again in a few minutes." };
  }

  // Calling or sharing reveals a number, so it also counts toward the contact limit (audit L1).
  if (next !== "save" && !(await withinRateLimit(`contact:${account.id}`, rateRules.contactRevealPerUser))) {
    return { ok: false, error: "You're going a bit fast. Please try again in a few minutes." };
  }

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { data: plan, error } = await supabase
    .from("saved_plans")
    .insert({
      user_id: account.id,
      package_id: d.packageId,
      option_ids: [...(d.durationId ? [d.durationId] : []), ...d.addonIds],
      event_date: d.eventDate ?? null,
      city_id: d.cityId ?? null,
      notes: d.notes ?? null,
    })
    .select("id, creator_id, estimated_total_inr, snapshot, event_date, notes")
    .single();
  if (error || !plan) {
    if (!["P0002", "23514", "22023"].includes(error?.code ?? ""))
      console.error("plan insert failed", error?.code);
    return { ok: false, error: planErrorMessage(error?.code, error?.message) };
  }
  revalidatePath("/plans");
  const outcome: PlanOutcome = { planId: plan.id, total: plan.estimated_total_inr };

  if (next === "whatsapp") {
    const shared = await shareHref(plan.id, plan.snapshot as PlanSnapshot, plan);
    if (!shared.ok) return { ok: false, error: `Your plan is saved, but ${shared.error.toLowerCase()}` };
    outcome.href = shared.href;
  } else if (next === "call" && plan.creator_id) {
    const { data: phone } = await supabase.rpc("reveal_creator_contact", {
      target: plan.creator_id,
      channel: "call",
    });
    if (!phone)
      return { ok: false, error: "Your plan is saved, but this creator hasn't added a phone number." };
    outcome.href = `tel:${phone}`;
  }
  return { ok: true, data: outcome };
}

async function shareHref(
  planId: string,
  snapshot: PlanSnapshot,
  plan: { event_date: string | null; notes: string | null; estimated_total_inr: number },
): Promise<{ ok: true; href: string } | { ok: false; error: string }> {
  const supabase = await createSupabaseServerClient();
  const { data: phone, error } = await supabase.rpc("share_plan", { target: planId });
  if (error) return { ok: false, error: "This creator isn't available any more." };
  if (!phone) return { ok: false, error: "This creator hasn't added a WhatsApp number." };
  const path = servicePath(snapshot);
  const text = planText(summaryFromSnapshot(snapshot, plan, path ? absoluteUrl(path) : undefined));
  return { ok: true, href: whatsappHref(phone, text) };
}

/** Share a saved plan again from My plans. */
export async function sharePlan(planId: string): Promise<ActionResult<{ href: string }>> {
  if (!z.uuid().safeParse(planId).success) return { ok: false, error: "Plan not found." };
  const account = await getActiveAccount();
  if (!account) return { ok: false, error: "Please sign in." };
  if (!(await withinRateLimit(`contact:${account.id}`, rateRules.contactRevealPerUser))) {
    return { ok: false, error: "You're going a bit fast. Please try again in a few minutes." };
  }
  const supabase = await createSupabaseServerClient();
  const { data: plan } = await supabase
    .from("saved_plans")
    .select("id, snapshot, event_date, notes, estimated_total_inr")
    .eq("id", planId)
    .maybeSingle();
  if (!plan) return { ok: false, error: "Plan not found." };
  const shared = await shareHref(plan.id, plan.snapshot as PlanSnapshot, plan);
  if (!shared.ok) return shared;
  revalidatePath("/plans");
  return { ok: true, data: { href: shared.href } };
}

export async function deletePlan(planId: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(planId).success) return { ok: false, error: "Plan not found." };
  const account = await getActiveAccount();
  if (!account) return { ok: false, error: "Please sign in." };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("saved_plans").delete().eq("id", planId).eq("user_id", account.id);
  if (error) return { ok: false, error: "We couldn't delete that plan. Please try again." };
  revalidatePath("/plans");
  return { ok: true };
}
