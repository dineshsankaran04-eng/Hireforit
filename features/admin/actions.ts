"use server";

import { revalidatePath } from "next/cache";
import { getActiveAccount } from "@/lib/auth/guards";
import { deleteImages } from "@/lib/media/upload";
import { rateRules, withinRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/utils/action-result";
import { categorySchema, citySchema, moderationSchema } from "./schema";

/**
 * Admin writes. Each action: validate (Zod) → active admin → rate limit → call the
 * admin_* database function as the signed-in admin. The function checks is_admin()
 * again and writes the audit log in the same transaction as the change.
 */

const TRY_AGAIN = "That didn't work. Please reload the page and try again.";

async function signedInAdmin() {
  const account = await getActiveAccount();
  if (!account?.isAdmin)
    return { error: { ok: false, error: "Admins only. Please sign in again." } as ActionResult };
  if (!(await withinRateLimit(`admin:${account.id}`, rateRules.adminWritesPerUser))) {
    return { error: { ok: false, error: "Please wait a moment and try again." } as ActionResult };
  }
  return { account };
}

function databaseMessage(code: string | undefined): string {
  if (code === "P0002") return "That item no longer exists. Please reload the page.";
  if (code === "42501") return "That isn't allowed. Admin accounts can't be suspended here.";
  if (code === "23505") return "That name or address is already used.";
  if (code === "23514") return "Please check the values.";
  return TRY_AGAIN;
}

function refreshAdmin() {
  revalidatePath("/admin", "layout");
  revalidatePath("/explore");
}

/** Hide, remove, restore or keep content; suspend or restore creators and accounts. */
export async function moderate(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = moderationSchema.safeParse({
    kind: formData.get("kind"),
    target: formData.get("target"),
    decision: formData.get("decision"),
    note: formData.get("note") || undefined,
  });
  if (!parsed.success)
    return { ok: false, error: "Please check the form", fieldErrors: parsed.error.flatten().fieldErrors };
  const { account, error: denied } = await signedInAdmin();
  if (!account) return denied;

  const { kind, target, decision } = parsed.data;
  const note = parsed.data.note || undefined;
  const supabase = await createSupabaseServerClient();
  const status = { publish: "published", hide: "hidden", remove: "removed" } as const;
  let code: string | undefined;

  if (decision === "keep") {
    const r = await supabase.rpc("admin_resolve_reports", { kind, target, outcome: "dismissed", note });
    code = r.error?.code;
  } else if (decision === "publish" || decision === "hide" || decision === "remove") {
    const fn = kind === "experience" ? "admin_set_experience_status" : "admin_set_portfolio_item_status";
    const r = await supabase.rpc(fn, { target, new_status: status[decision], note });
    code = r.error?.code;
  } else if (decision === "remove_photo") {
    const r = await supabase.rpc("admin_remove_experience_photo", { target, note }).maybeSingle();
    code = r.error?.code;
    if (r.data) await deleteImages(r.data.experience_id, [r.data.image_path, r.data.thumb_path]);
  } else {
    const fn = kind === "creator" ? "admin_set_creator_status" : "admin_set_account_status";
    const r = await supabase.rpc(fn, { target, suspend: decision === "suspend", note });
    code = r.error?.code;
  }

  if (code) return { ok: false, error: databaseMessage(code) };
  refreshAdmin();
  return { ok: true, message: "Done. It's in the audit log." };
}

const checked = (formData: FormData, name: string) => formData.get(name) === "on";

export async function saveCategory(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = categorySchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug"),
    icon: formData.get("icon") || undefined,
    sortOrder: formData.get("sortOrder") || 0,
    isActive: checked(formData, "isActive"),
  });
  if (!parsed.success)
    return { ok: false, error: "Please check the form", fieldErrors: parsed.error.flatten().fieldErrors };
  const { account, error: denied } = await signedInAdmin();
  if (!account) return denied;
  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_save_category", {
    target: d.id,
    name: d.name,
    slug: d.slug,
    icon: d.icon ?? "",
    sort_order: d.sortOrder,
    is_active: d.isActive,
  });
  if (error) return { ok: false, error: databaseMessage(error.code) };
  refreshAdmin();
  revalidatePath("/", "layout");
  return { ok: true, message: d.id ? "Category saved" : "Category added" };
}

export async function saveCity(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = citySchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    state: formData.get("state"),
    slug: formData.get("slug"),
    sortOrder: formData.get("sortOrder") || 0,
    isActive: checked(formData, "isActive"),
  });
  if (!parsed.success)
    return { ok: false, error: "Please check the form", fieldErrors: parsed.error.flatten().fieldErrors };
  const { account, error: denied } = await signedInAdmin();
  if (!account) return denied;
  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_save_city", {
    target: d.id,
    name: d.name,
    state: d.state,
    slug: d.slug,
    sort_order: d.sortOrder,
    is_active: d.isActive,
  });
  if (error) return { ok: false, error: databaseMessage(error.code) };
  refreshAdmin();
  revalidatePath("/", "layout");
  return { ok: true, message: d.id ? "City saved" : "City added" };
}
