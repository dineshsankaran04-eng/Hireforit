"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "@/lib/config/zod";
import { getActiveAccount } from "@/lib/auth/guards";
import { deleteImages, storeImagePair } from "@/lib/media/upload";
import { rateRules, withinRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/utils/action-result";
import { slugify } from "@/features/creators/slug";
import { packageSchema, profileSchema, serviceSchema } from "./schema";

/**
 * Creator Studio writes. Each action: validate input (Zod) → verified account with a
 * creator profile (never an id from the browser) → rate limit → write as that user,
 * so RLS checks ownership a second time in the database.
 */

type Creator = { accountId: string; creatorId: string; slug: string };
const fail = (error: string, fieldErrors?: Record<string, string[] | undefined>): ActionResult => ({
  ok: false,
  error,
  fieldErrors,
});
const CHECK_FORM = "Please check the form";

/*
 * Server action arguments come straight from the browser and aren't type-checked at run
 * time, so ids and plain values are validated before anything else (audit L2).
 */
const uuid = z.uuid();
const validIds = (...values: unknown[]) => values.every((v) => uuid.safeParse(v).success);
const NOT_FOUND: ActionResult = { ok: false, error: "That item wasn't found. Please reload the page." };
const TRY_AGAIN = "We couldn't save that. Please try again.";

async function currentCreator(kind: "write" | "upload" = "write"): Promise<Creator | ActionResult> {
  const account = await getActiveAccount();
  if (!account) return fail("Please sign in again.");
  if (!account.creator) return fail("Set up your creator profile first.");
  const rule = kind === "upload" ? rateRules.uploadsPerUser : rateRules.studioWritesPerUser;
  if (!(await withinRateLimit(`studio:${kind}:${account.id}`, rule))) {
    return fail("You're going a bit fast. Please wait a few minutes and try again.");
  }
  return { accountId: account.id, creatorId: account.creator.id, slug: account.creator.slug };
}

function isCreator(value: Creator | ActionResult): value is Creator {
  return "creatorId" in value;
}

function refresh(slug: string, ...paths: string[]) {
  for (const p of paths) revalidatePath(p);
  revalidatePath(`/creator/${slug}`);
}

/** Readable message for the database's "not ready to publish" error. */
const gapLabels: Record<string, string> = {
  photo: "a profile photo",
  intro: "an intro of at least 20 characters",
  city: "your city",
  contact: "a phone or WhatsApp number",
  price: "a starting price",
  category: "at least one category",
  portfolio: "at least 3 portfolio photos",
  service: "at least one published service",
};

/* ------------------------------------------------------------------ profile */

export async function saveProfile(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = profileSchema.safeParse({
    displayName: formData.get("displayName"),
    slug: formData.get("slug"),
    bio: formData.get("bio") ?? "",
    cityId: formData.get("cityId") ?? "",
    contactPhone: formData.get("contactPhone") ?? "",
    whatsappPhone: formData.get("whatsappPhone") ?? "",
    startingPrice: formData.get("startingPrice") ?? "",
    specialties: formData.get("specialties") ?? "",
    categories: formData.getAll("categories"),
  });
  if (!parsed.success) return fail(CHECK_FORM, parsed.error.flatten().fieldErrors);
  const me = await currentCreator();
  if (!isCreator(me)) return me;
  const d = parsed.data;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("creator_profiles")
    .update({
      display_name: d.displayName,
      slug: d.slug,
      bio: d.bio || null,
      city_id: d.cityId || null,
      contact_phone: d.contactPhone,
      whatsapp_phone: d.whatsappPhone,
      starting_price_inr: d.startingPrice,
      specialties: d.specialties,
    })
    .eq("id", me.creatorId);
  if (error) {
    if (error.code === "23505") return fail(CHECK_FORM, { slug: ["That address is taken. Try another."] });
    if (error.code === "23514") return fail(CHECK_FORM, { slug: ["That address isn't available."] });
    console.error("profile update failed", error.code);
    return fail(TRY_AGAIN);
  }

  // Replace categories with the new selection.
  const wanted = [...new Set(d.categories)];
  const { data: current } = await supabase
    .from("creator_categories")
    .select("category_id")
    .eq("creator_id", me.creatorId);
  const have = new Set((current ?? []).map((c) => c.category_id));
  const remove = [...have].filter((id) => !wanted.includes(id));
  const add = wanted.filter((id) => !have.has(id));
  if (remove.length) {
    const { error: e } = await supabase
      .from("creator_categories")
      .delete()
      .eq("creator_id", me.creatorId)
      .in("category_id", remove);
    if (e) return fail(TRY_AGAIN);
  }
  if (add.length) {
    const { error: e } = await supabase
      .from("creator_categories")
      .insert(add.map((category_id) => ({ creator_id: me.creatorId, category_id })));
    if (e) return fail(TRY_AGAIN);
  }

  refresh(me.slug, "/studio", "/studio/profile");
  if (d.slug !== me.slug) revalidatePath(`/creator/${d.slug}`);
  return { ok: true, message: "Profile saved" };
}

export async function uploadAvatar(formData: FormData): Promise<ActionResult<{ path: string }>> {
  const me = await currentCreator("upload");
  if (!isCreator(me)) return me as ActionResult<{ path: string }>;
  const stored = await storeImagePair(formData, "avatars", me.creatorId);
  if (!stored.ok) return stored;

  const supabase = await createSupabaseServerClient();
  const { data: before } = await supabase
    .from("creator_profiles")
    .select("avatar_path")
    .eq("id", me.creatorId)
    .single();
  const { error } = await supabase
    .from("creator_profiles")
    .update({ avatar_path: stored.displayKey })
    .eq("id", me.creatorId);
  if (error) {
    await deleteImages(me.creatorId, [stored.displayKey, stored.thumbKey]);
    return fail(TRY_AGAIN) as ActionResult<{ path: string }>;
  }
  const old = before?.avatar_path;
  if (old) await deleteImages(me.creatorId, [old, old.replace(/-d\.(webp|jpg)$/, "-t.$1")]);
  refresh(me.slug, "/studio", "/studio/profile");
  return { ok: true, data: { path: stored.displayKey }, message: "Photo updated" };
}

export async function setPublished(publish: boolean): Promise<ActionResult> {
  if (typeof publish !== "boolean") return NOT_FOUND;
  const me = await currentCreator();
  if (!isCreator(me)) return me;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("creator_profiles")
    .update({ status: publish ? "published" : "draft" })
    .eq("id", me.creatorId);
  if (error) {
    if (error.code === "23514") {
      const missing = (error.message.split(": ")[1] ?? "").split(", ").map((g) => gapLabels[g] ?? g);
      return fail(`Before publishing, add ${missing.join(", ")}.`);
    }
    return fail(TRY_AGAIN);
  }
  refresh(me.slug, "/studio", "/studio/profile");
  return { ok: true, message: publish ? "Your profile is live" : "Your profile is hidden" };
}

/* ---------------------------------------------------------------- portfolio */

export async function addPortfolioImage(formData: FormData): Promise<ActionResult> {
  const me = await currentCreator("upload");
  if (!isCreator(me)) return me;
  const supabase = await createSupabaseServerClient();
  const { count } = await supabase
    .from("portfolio_items")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", me.creatorId)
    .is("deleted_at", null);
  if ((count ?? 0) >= 60) return fail("You can show up to 60 photos. Remove one to add another.");

  const stored = await storeImagePair(formData, "portfolio", me.creatorId);
  if (!stored.ok) return stored;
  const caption =
    String(formData.get("caption") ?? "")
      .trim()
      .slice(0, 200) || null;
  const { error } = await supabase.from("portfolio_items").insert({
    creator_id: me.creatorId,
    image_path: stored.displayKey,
    thumb_path: stored.thumbKey,
    width: stored.width,
    height: stored.height,
    caption,
    sort_order: (count ?? 0) + 1,
  });
  if (error) {
    await deleteImages(me.creatorId, [stored.displayKey, stored.thumbKey]);
    return fail(TRY_AGAIN);
  }
  refresh(me.slug, "/studio", "/studio/portfolio");
  return { ok: true, message: "Photo added" };
}

export async function updateCaption(itemId: string, caption: string): Promise<ActionResult> {
  if (!validIds(itemId) || typeof caption !== "string") return NOT_FOUND;
  const me = await currentCreator();
  if (!isCreator(me)) return me;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("portfolio_items")
    .update({ caption: caption.trim().slice(0, 200) || null })
    .eq("id", itemId)
    .eq("creator_id", me.creatorId);
  if (error) return fail(TRY_AGAIN);
  refresh(me.slug, "/studio/portfolio");
  return { ok: true, message: "Caption saved" };
}

/** Moves a photo one place earlier or later by swapping sort positions. */
export async function movePortfolioItem(itemId: string, direction: "up" | "down"): Promise<ActionResult> {
  if (!validIds(itemId) || (direction !== "up" && direction !== "down")) return NOT_FOUND;
  const me = await currentCreator();
  if (!isCreator(me)) return me;
  const supabase = await createSupabaseServerClient();
  const { data: items } = await supabase
    .from("portfolio_items")
    .select("id")
    .eq("creator_id", me.creatorId)
    .is("deleted_at", null)
    .order("sort_order")
    .order("created_at");
  const ids = (items ?? []).map((i) => i.id);
  const from = ids.indexOf(itemId);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= ids.length) return { ok: true };
  [ids[from], ids[to]] = [ids[to]!, ids[from]!];
  const results = await Promise.all(
    ids.map((id, index) =>
      supabase
        .from("portfolio_items")
        .update({ sort_order: index + 1 })
        .eq("id", id)
        .eq("creator_id", me.creatorId),
    ),
  );
  if (results.some((r) => r.error)) return fail(TRY_AGAIN);
  refresh(me.slug, "/studio/portfolio");
  return { ok: true };
}

export async function deletePortfolioItem(itemId: string): Promise<ActionResult> {
  if (!validIds(itemId)) return NOT_FOUND;
  const me = await currentCreator();
  if (!isCreator(me)) return me;
  const supabase = await createSupabaseServerClient();
  const { data: item } = await supabase
    .from("portfolio_items")
    .select("image_path, thumb_path")
    .eq("id", itemId)
    .eq("creator_id", me.creatorId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!item) return fail("That photo was already removed.");
  // Soft delete keeps the record for moderation history; the files themselves are removed.
  const { error } = await supabase
    .from("portfolio_items")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", itemId)
    .eq("creator_id", me.creatorId);
  if (error) return fail(TRY_AGAIN);
  await supabase.from("service_portfolio_items").delete().eq("portfolio_item_id", itemId);
  await deleteImages(me.creatorId, [item.image_path, item.thumb_path]);
  refresh(me.slug, "/studio", "/studio/portfolio");
  return { ok: true, message: "Photo removed" };
}

/* ----------------------------------------------------------------- services */

async function uniqueServiceSlug(creatorId: string, name: string, exceptId?: string): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const base = slugify(name).slice(0, 50) || "service";
  const { data } = await supabase
    .from("services")
    .select("id, slug")
    .eq("creator_id", creatorId)
    .is("deleted_at", null)
    .like("slug", `${base}%`);
  const taken = new Set((data ?? []).filter((s) => s.id !== exceptId).map((s) => s.slug));
  if (!taken.has(base)) return base;
  for (let n = 2; n < 100; n += 1) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

function parseService(formData: FormData) {
  return serviceSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    startingPrice: formData.get("startingPrice"),
    durationMinutes: formData.get("durationMinutes") ?? "",
    publish: formData.get("publish") === "on",
  });
}

export async function createService(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = parseService(formData);
  if (!parsed.success) return fail(CHECK_FORM, parsed.error.flatten().fieldErrors);
  const me = await currentCreator();
  if (!isCreator(me)) return me;
  const supabase = await createSupabaseServerClient();
  const d = parsed.data;
  const { data, error } = await supabase
    .from("services")
    .insert({
      creator_id: me.creatorId,
      name: d.name,
      slug: await uniqueServiceSlug(me.creatorId, d.name),
      description: d.description || null,
      starting_price_inr: d.startingPrice,
      duration_minutes: d.durationMinutes,
      status: d.publish ? "published" : "draft",
    })
    .select("id")
    .single();
  if (error || !data) {
    if (error?.code === "23514") return fail("You can offer up to 20 services.");
    return fail(TRY_AGAIN);
  }
  refresh(me.slug, "/studio", "/studio/services");
  redirect(`/studio/services/${data.id}`);
}

export async function updateService(
  serviceId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  if (!validIds(serviceId)) return NOT_FOUND;
  const parsed = parseService(formData);
  if (!parsed.success) return fail(CHECK_FORM, parsed.error.flatten().fieldErrors);
  const me = await currentCreator();
  if (!isCreator(me)) return me;
  const supabase = await createSupabaseServerClient();
  const d = parsed.data;
  const { error } = await supabase
    .from("services")
    .update({
      name: d.name,
      slug: await uniqueServiceSlug(me.creatorId, d.name, serviceId),
      description: d.description || null,
      starting_price_inr: d.startingPrice,
      duration_minutes: d.durationMinutes,
      status: d.publish ? "published" : "draft",
    })
    .eq("id", serviceId)
    .eq("creator_id", me.creatorId);
  if (error) return fail(TRY_AGAIN);
  refresh(me.slug, "/studio", "/studio/services", `/studio/services/${serviceId}`);
  return { ok: true, message: "Service saved" };
}

export async function uploadServiceCover(serviceId: string, formData: FormData): Promise<ActionResult> {
  if (!validIds(serviceId)) return NOT_FOUND;
  const me = await currentCreator("upload");
  if (!isCreator(me)) return me;
  const supabase = await createSupabaseServerClient();
  const { data: service } = await supabase
    .from("services")
    .select("cover_path")
    .eq("id", serviceId)
    .eq("creator_id", me.creatorId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!service) return fail("That service no longer exists.");
  const stored = await storeImagePair(formData, "services", me.creatorId);
  if (!stored.ok) return stored;
  const { error } = await supabase
    .from("services")
    .update({ cover_path: stored.displayKey })
    .eq("id", serviceId)
    .eq("creator_id", me.creatorId);
  if (error) {
    await deleteImages(me.creatorId, [stored.displayKey, stored.thumbKey]);
    return fail(TRY_AGAIN);
  }
  const old = service.cover_path;
  if (old) await deleteImages(me.creatorId, [old, old.replace(/-d\.(webp|jpg)$/, "-t.$1")]);
  refresh(me.slug, "/studio/services", `/studio/services/${serviceId}`);
  return { ok: true, message: "Cover updated" };
}

export async function deleteService(serviceId: string): Promise<ActionResult> {
  if (!validIds(serviceId)) return NOT_FOUND;
  const me = await currentCreator();
  if (!isCreator(me)) return me;
  const supabase = await createSupabaseServerClient();
  const { data: service } = await supabase
    .from("services")
    .select("cover_path")
    .eq("id", serviceId)
    .eq("creator_id", me.creatorId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!service) return fail("That service was already removed.");
  const { error } = await supabase
    .from("services")
    .update({ deleted_at: new Date().toISOString(), status: "draft" })
    .eq("id", serviceId)
    .eq("creator_id", me.creatorId);
  if (error) return fail(TRY_AGAIN);
  const old = service.cover_path;
  if (old) await deleteImages(me.creatorId, [old, old.replace(/-d\.(webp|jpg)$/, "-t.$1")]);
  refresh(me.slug, "/studio", "/studio/services");
  return { ok: true, message: "Service removed" };
}

export async function setServiceImages(serviceId: string, itemIds: string[]): Promise<ActionResult> {
  if (!validIds(serviceId) || !Array.isArray(itemIds) || !validIds(...itemIds.slice(0, 100)))
    return NOT_FOUND;
  const me = await currentCreator();
  if (!isCreator(me)) return me;
  const ids = [...new Set(itemIds)].slice(0, 30);
  const supabase = await createSupabaseServerClient();
  const { error: e1 } = await supabase.from("service_portfolio_items").delete().eq("service_id", serviceId);
  if (e1) return fail(TRY_AGAIN);
  if (ids.length) {
    const { error } = await supabase
      .from("service_portfolio_items")
      .insert(ids.map((portfolio_item_id) => ({ service_id: serviceId, portfolio_item_id })));
    if (error) return fail(TRY_AGAIN);
  }
  refresh(me.slug, `/studio/services/${serviceId}`);
  return { ok: true, message: "Photos linked" };
}

/* ------------------------------------------------------- packages and options */

export type PackageInput = {
  name: string;
  price: string | number;
  inclusions: string;
  options: { kind: "duration" | "addon"; label: string; priceDelta: string | number; isDefault: boolean }[];
};

/** Creates or replaces a package and its planner options in one go. */
export async function savePackage(
  serviceId: string,
  packageId: string | null,
  input: PackageInput,
): Promise<ActionResult<{ id: string }>> {
  if (!validIds(serviceId) || (packageId !== null && !validIds(packageId))) {
    return NOT_FOUND as ActionResult<{ id: string }>;
  }
  const parsed = packageSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      error: first?.message ?? CHECK_FORM,
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const me = await currentCreator();
  if (!isCreator(me)) return me as ActionResult<{ id: string }>;
  const d = parsed.data;

  // Exactly one default duration when durations exist.
  const durations = d.options.filter((o) => o.kind === "duration");
  if (durations.length && durations.filter((o) => o.isDefault).length !== 1) {
    durations.forEach((o, i) => (o.isDefault = i === 0));
  }
  d.options.filter((o) => o.kind === "addon").forEach((o) => (o.isDefault = false));

  const supabase = await createSupabaseServerClient();
  let id = packageId;
  if (id) {
    const { error } = await supabase
      .from("packages")
      .update({ name: d.name, price_inr: d.price, inclusions: d.inclusions })
      .eq("id", id)
      .eq("service_id", serviceId);
    if (error) return { ok: false, error: TRY_AGAIN };
    const { error: e2 } = await supabase.from("package_options").delete().eq("package_id", id);
    if (e2) return { ok: false, error: TRY_AGAIN };
  } else {
    const { count } = await supabase
      .from("packages")
      .select("id", { count: "exact", head: true })
      .eq("service_id", serviceId);
    const { data, error } = await supabase
      .from("packages")
      .insert({
        service_id: serviceId,
        name: d.name,
        price_inr: d.price,
        inclusions: d.inclusions,
        sort_order: (count ?? 0) + 1,
      })
      .select("id")
      .single();
    if (error || !data) {
      return { ok: false, error: error?.code === "23514" ? "Up to 5 packages per service." : TRY_AGAIN };
    }
    id = data.id;
  }
  if (d.options.length) {
    const { error } = await supabase.from("package_options").insert(
      d.options.map((o, i) => ({
        package_id: id!,
        kind: o.kind,
        label: o.label,
        price_delta_inr: o.priceDelta,
        is_default: o.isDefault,
        sort_order: i + 1,
      })),
    );
    if (error) return { ok: false, error: TRY_AGAIN };
  }
  refresh(me.slug, `/studio/services/${serviceId}`, "/studio/services");
  return { ok: true, data: { id: id! }, message: "Package saved" };
}

export async function deletePackage(serviceId: string, packageId: string): Promise<ActionResult> {
  if (!validIds(serviceId, packageId)) return NOT_FOUND;
  const me = await currentCreator();
  if (!isCreator(me)) return me;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("packages").delete().eq("id", packageId).eq("service_id", serviceId);
  if (error) return fail(TRY_AGAIN);
  refresh(me.slug, `/studio/services/${serviceId}`, "/studio/services");
  return { ok: true, message: "Package removed" };
}
