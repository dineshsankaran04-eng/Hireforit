import "server-only";
import { cache } from "react";
import { z } from "@/lib/config/zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { queryFailed } from "@/lib/supabase/query-error";

const isId = (id: string) => z.uuid().safeParse(id).success;

export type ExperiencePhoto = {
  id: string;
  image_path: string;
  thumb_path: string;
  width: number;
  height: number;
};

/** A public experience, or the signed-in author's own in any state. Null when neither. */
export const getExperience = cache(async (id: string) => {
  if (!isId(id)) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("experience_detail", { target: id });
  if (error) throw queryFailed("getExperience", error);
  const row = data?.[0];
  return row ? { ...row, photos: (row.photos ?? []) as ExperiencePhoto[] } : null;
});

export type ExperienceCardData = Awaited<ReturnType<typeof listExperiences>>[number];

/** Public experiences, newest first, about one creator or all of them. */
export async function listExperiences(options: { creatorId?: string; limit?: number } = {}) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("list_experiences", {
    about_creator: options.creatorId,
    page_size: options.limit ?? 12,
  });
  if (error) throw queryFailed("listExperiences", error);
  return data ?? [];
}

export async function getExperienceSummary(creatorId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("creator_experience_summary", { target: creatorId });
  if (error) throw queryFailed("getExperienceSummary", error);
  const row = data?.[0];
  return {
    count: row?.experience_count ?? 0,
    ratingCount: row?.rating_count ?? 0,
    average: row?.average_rating == null ? null : Number(row.average_rating),
  };
}

/** The signed-in person's experiences, in any state except deleted. */
export async function listMyExperiences(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("experiences")
    .select("id, title, status, created_at, creator:creator_profiles(display_name, slug)")
    .eq("author_id", userId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw queryFailed("listMyExperiences", error);
  return data ?? [];
}

/** What the share form needs about the creator: public creators only. */
export async function getCreatorForExperience(slug: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("creator_profiles")
    .select(
      "id, owner_id, display_name, slug, status, city_id, services(id, name, status, deleted_at, sort_order)",
    )
    .eq("slug", slug)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw queryFailed("getCreatorForExperience", error);
  if (!data) return null;
  const services = data.services
    .filter((s) => s.status === "published" && !s.deleted_at)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((s) => ({ id: s.id, name: s.name }));
  return { ...data, services };
}

export type NotificationData = Awaited<ReturnType<typeof listNotifications>>[number];

export async function listNotifications(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, payload, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw queryFailed("listNotifications", error);
  return (data ?? []).map((n) => ({
    ...n,
    payload: (n.payload ?? {}) as { experience_id?: string; title?: string },
  }));
}
