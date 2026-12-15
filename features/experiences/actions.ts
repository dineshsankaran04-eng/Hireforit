"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "@/lib/config/zod";
import { getActiveAccount } from "@/lib/auth/guards";
import { deleteImages, storeImagePair } from "@/lib/media/upload";
import { rateRules, withinRateLimit, type RateRule } from "@/lib/security/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/utils/action-result";
import { experienceSchema, newExperienceSchema, reportSchema } from "./schema";

/**
 * Experience, report and notification writes. Each action: validate input (Zod) →
 * active account → rate limit → write as that user, so RLS and the database rules
 * (author, public creator, service of that creator, photo limit) check again.
 */

const fail = (error: string, fieldErrors?: Record<string, string[] | undefined>): ActionResult => ({
  ok: false,
  error,
  fieldErrors,
});
const uuid = z.uuid();
const validIds = (...values: unknown[]) => values.every((v) => uuid.safeParse(v).success);
const NOT_FOUND: ActionResult = { ok: false, error: "That experience wasn't found. Please reload the page." };
const TRY_AGAIN = "We couldn't save that. Please try again.";
const SLOW_DOWN = "You're going a bit fast. Please wait a while and try again.";

async function signedIn(bucket: string, rule: RateRule) {
  const account = await getActiveAccount();
  if (!account) return { error: fail("Please sign in again.") };
  if (!(await withinRateLimit(`${bucket}:${account.id}`, rule))) return { error: fail(SLOW_DOWN) };
  return { account };
}

function formFields(formData: FormData) {
  return {
    title: formData.get("title") ?? "",
    body: formData.get("body") ?? "",
    rating: formData.get("rating") ?? "",
    serviceId: formData.get("serviceId") ?? "",
    cityId: formData.get("cityId") ?? "",
  };
}

/** Messages for the database's own rule errors. */
function databaseMessage(code: string | undefined): string {
  if (code === "23505")
    return "You've already shared an experience about this creator. You can edit it from your account.";
  if (code === "P0002") return "That creator or service isn't available any more.";
  if (code === "42501") return "You can't share an experience about your own profile.";
  return TRY_AGAIN;
}

function refreshExperience(id: string, creatorSlug?: string) {
  revalidatePath(`/experiences/${id}`);
  revalidatePath("/account");
  revalidatePath("/explore");
  if (creatorSlug) revalidatePath(`/creator/${creatorSlug}`);
}

/** Share an experience about `creatorId`, then add photos on its page. */
export async function createExperience(
  creatorId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  if (!validIds(creatorId)) return fail("That creator wasn't found.");
  const parsed = newExperienceSchema.safeParse({ ...formFields(formData), consent: formData.get("consent") });
  if (!parsed.success) return fail("Please check the form", parsed.error.flatten().fieldErrors);
  const { account, error: denied } = await signedIn("experience:new", rateRules.experiencesPerUser);
  if (!account) return denied;

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("experiences")
    .insert({
      creator_id: creatorId,
      service_id: d.serviceId ?? null,
      title: d.title,
      body: d.body,
      rating: d.rating ?? null,
      city_id: d.cityId ?? null,
      consent_at: new Date().toISOString(),
    })
    .select("id, creator:creator_profiles(slug)")
    .single();
  if (error || !data) return fail(databaseMessage(error?.code));
  refreshExperience(data.id, data.creator?.slug);
  redirect(`/experiences/${data.id}?shared=1`);
}

export async function updateExperience(
  id: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  if (!validIds(id)) return NOT_FOUND;
  const parsed = experienceSchema.safeParse(formFields(formData));
  if (!parsed.success) return fail("Please check the form", parsed.error.flatten().fieldErrors);
  const { account, error: denied } = await signedIn("experience:edit", rateRules.experienceEditsPerUser);
  if (!account) return denied;

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("experiences")
    .update({
      service_id: d.serviceId ?? null,
      title: d.title,
      body: d.body,
      rating: d.rating ?? null,
      city_id: d.cityId ?? null,
    })
    .eq("id", id)
    .eq("author_id", account.id)
    .is("deleted_at", null)
    .select("id, creator:creator_profiles(slug)");
  if (error) return fail(databaseMessage(error.code));
  if (!data?.length) return NOT_FOUND;
  refreshExperience(id, data[0]?.creator?.slug);
  redirect(`/experiences/${id}`);
}

export async function deleteExperience(id: string): Promise<ActionResult> {
  if (!validIds(id)) return NOT_FOUND;
  const { account, error: denied } = await signedIn("experience:edit", rateRules.experienceEditsPerUser);
  if (!account) return denied;
  const supabase = await createSupabaseServerClient();
  // Photos first, while the experience is still the author's (RLS checks that):
  // the record itself stays (soft delete) for moderation history.
  const { data: photos, error: photoError } = await supabase
    .from("experience_photos")
    .delete()
    .eq("experience_id", id)
    .select("image_path, thumb_path");
  if (photoError) return fail(TRY_AGAIN);
  const { data, error } = await supabase
    .from("experiences")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("author_id", account.id)
    .is("deleted_at", null)
    .select("id, creator:creator_profiles(slug)");
  if (error) return fail(TRY_AGAIN);
  if (!data?.length) return NOT_FOUND;
  await deleteImages(
    id,
    (photos ?? []).flatMap((p) => [p.image_path, p.thumb_path]),
  );
  refreshExperience(id, data[0]?.creator?.slug);
  return { ok: true, message: "Experience deleted" };
}

export async function addExperiencePhoto(id: string, formData: FormData): Promise<ActionResult> {
  if (!validIds(id)) return NOT_FOUND;
  const { account, error: denied } = await signedIn("experience:upload", rateRules.uploadsPerUser);
  if (!account) return denied;
  const supabase = await createSupabaseServerClient();
  const { data: experience } = await supabase
    .from("experiences")
    .select("id, creator:creator_profiles(slug), photos:experience_photos(count)")
    .eq("id", id)
    .eq("author_id", account.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!experience) return NOT_FOUND;
  const count = experience.photos[0]?.count ?? 0;
  if (count >= 6) return fail("You can add up to 6 photos.");

  const stored = await storeImagePair(formData, "experiences", id);
  if (!stored.ok) return stored;
  const { error } = await supabase.from("experience_photos").insert({
    experience_id: id,
    image_path: stored.displayKey,
    thumb_path: stored.thumbKey,
    width: stored.width,
    height: stored.height,
    sort_order: count + 1,
  });
  if (error) {
    await deleteImages(id, [stored.displayKey, stored.thumbKey]);
    return fail(error.code === "23514" ? "You can add up to 6 photos." : TRY_AGAIN);
  }
  refreshExperience(id, experience.creator?.slug);
  return { ok: true, message: "Photo added" };
}

export async function removeExperiencePhoto(id: string, photoId: string): Promise<ActionResult> {
  if (!validIds(id, photoId)) return NOT_FOUND;
  const { account, error: denied } = await signedIn("experience:edit", rateRules.experienceEditsPerUser);
  if (!account) return denied;
  const supabase = await createSupabaseServerClient();
  // RLS only lets authors delete photos of their own experiences.
  const { data, error } = await supabase
    .from("experience_photos")
    .delete()
    .eq("id", photoId)
    .eq("experience_id", id)
    .select("image_path, thumb_path");
  if (error) return fail(TRY_AGAIN);
  const photo = data?.[0];
  if (!photo) return fail("That photo was already removed.");
  await deleteImages(id, [photo.image_path, photo.thumb_path]);
  refreshExperience(id);
  return { ok: true, message: "Photo removed" };
}

/** Report an experience, a photo or a creator. Three different people hide an experience. */
export async function reportContent(input: unknown): Promise<ActionResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return fail("Please choose a reason.");
  const { account, error: denied } = await signedIn("report", rateRules.reportsPerUser);
  if (!account) return denied;
  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("report_content", {
    target_type: d.targetType,
    target_id: d.targetId,
    reason: d.reason,
    details: d.details || undefined,
  });
  if (error) {
    if (error.code === "P0002") return fail("You can't report this.");
    return fail("We couldn't send your report. Please try again.");
  }
  return {
    ok: true,
    message: data ? "Thanks. Our team will take a look." : "You've already reported this. Thanks.",
  };
}

export async function markNotificationsRead(): Promise<ActionResult> {
  const account = await getActiveAccount();
  if (!account) return fail("Please sign in again.");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", account.id)
    .is("read_at", null);
  if (error) return fail(TRY_AGAIN);
  return { ok: true };
}
