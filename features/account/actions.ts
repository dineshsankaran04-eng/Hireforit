"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "@/lib/config/zod";
import { getActiveAccount } from "@/lib/auth/guards";
import { deleteImages } from "@/lib/media/upload";
import { rateRules, withinRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/utils/action-result";

/**
 * Deleting your own creator profile or your whole account. Both are permanent,
 * so the person types DELETE to confirm. Files are listed before the rows go
 * (the rows say where they are) and removed afterwards, each one checked
 * against its folder by deleteImages.
 */

const confirmSchema = z.object({ confirm: z.literal("DELETE", { error: "Type DELETE to confirm." }) });
const TRY_AGAIN = "We couldn't delete that. Please try again.";

type Supabase = Awaited<ReturnType<typeof createSupabaseServerClient>>;

async function confirmed(formData: FormData) {
  const parsed = confirmSchema.safeParse({ confirm: String(formData.get("confirm") ?? "").trim() });
  if (!parsed.success) {
    return {
      error: {
        ok: false,
        error: "Please check the form",
        fieldErrors: parsed.error.flatten().fieldErrors,
      } as ActionResult,
    };
  }
  const account = await getActiveAccount();
  if (!account) return { error: { ok: false, error: "Please sign in again." } as ActionResult };
  if (!(await withinRateLimit(`delete:${account.id}`, rateRules.studioWritesPerUser))) {
    return { error: { ok: false, error: "Please wait a while and try again." } as ActionResult };
  }
  return { account };
}

async function listFiles(supabase: Supabase, withAccount: boolean) {
  const { data, error } = await supabase.rpc("my_media_files", { with_account: withAccount });
  if (error) return null;
  return data;
}

async function removeFiles(files: { folder_id: string; path: string }[]) {
  const byFolder = new Map<string, string[]>();
  for (const f of files) byFolder.set(f.folder_id, [...(byFolder.get(f.folder_id) ?? []), f.path]);
  await Promise.all([...byFolder].map(([folder, keys]) => deleteImages(folder, keys)));
}

/** Deletes the signed-in person's creator profile, its portfolio, services and experiences about it. */
export async function deleteCreatorProfile(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { account, error: denied } = await confirmed(formData);
  if (!account) return denied;
  if (!account.creator) return { ok: false, error: "You don't have a creator profile." };

  const supabase = await createSupabaseServerClient();
  const files = await listFiles(supabase, false);
  if (!files) return { ok: false, error: TRY_AGAIN };
  const { error } = await supabase.rpc("delete_my_creator_profile");
  if (error) {
    if (error.code === "42501")
      return { ok: false, error: "This profile is suspended. Please contact us to remove it." };
    return { ok: false, error: TRY_AGAIN };
  }
  await removeFiles(files);
  revalidatePath("/", "layout");
  redirect("/account?creator-deleted=1");
}

/** Deletes the signed-in person's account and everything that belongs to it. */
export async function deleteAccount(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { account, error: denied } = await confirmed(formData);
  if (!account) return denied;
  if (account.isAdmin) return { ok: false, error: "Admin accounts can't be deleted here." };
  if (account.creator?.status === "suspended") {
    return {
      ok: false,
      error: "Your creator profile is suspended. Please contact us to delete your account.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const files = await listFiles(supabase, true);
  if (!files) return { ok: false, error: TRY_AGAIN };
  // Removing the sign-in removes the profile and, through the database's cascades,
  // the creator profile, plans, saves, experiences and notifications.
  const { error } = await createSupabaseAdminClient().auth.admin.deleteUser(account.id);
  if (error) {
    console.error("account delete failed", error.code ?? error.status ?? "unknown");
    return { ok: false, error: TRY_AGAIN };
  }
  await removeFiles(files);
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/?account-deleted=1");
}
