import "server-only";
import { cache } from "react";
import type { CreatorCardData } from "@/features/discovery/queries";
import { queryFailed } from "@/lib/supabase/query-error";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * A creator's public page. Visitors only get published profiles (RLS); the owner
 * also gets their own draft, shown as a preview. Phone numbers can't be
 * selected at all (column grants): `revealContact` hands them out one at a time after sign-in.
 */
export const getCreatorPage = cache(async (slug: string) => {
  const supabase = await createSupabaseServerClient();
  const { data: creator, error } = await supabase
    .from("creator_profiles")
    .select(
      `id, owner_id, display_name, slug, bio, avatar_path, starting_price_inr, specialties, status,
       has_contact_phone, has_whatsapp, is_unclaimed, public_url, source_name, source_checked_on,
       city:cities(name),
       creator_categories(category:categories(name, slug))`,
    )
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw queryFailed("getCreatorPage", error);
  if (!creator) return null;

  const [{ data: portfolio, error: portfolioError }, { data: services, error: servicesError }] =
    await Promise.all([
      supabase
        .from("portfolio_items")
        .select("id, image_path, thumb_path, width, height, caption")
        .eq("creator_id", creator.id)
        .eq("status", "published")
        .is("deleted_at", null)
        .order("sort_order")
        .order("created_at")
        .limit(60),
      supabase
        .from("services")
        .select(
          `id, name, slug, description, cover_path, starting_price_inr, duration_minutes,
         packages(id, name, price_inr, inclusions, sort_order,
           package_options(id, kind, label, price_delta_inr, is_default, sort_order))`,
        )
        .eq("creator_id", creator.id)
        .eq("status", "published")
        .is("deleted_at", null)
        .order("sort_order")
        .order("created_at"),
    ]);

  if (portfolioError || servicesError)
    throw queryFailed("getCreatorPage details", (portfolioError ?? servicesError)!);
  const { has_contact_phone, has_whatsapp, ...rest } = creator;
  return {
    ...rest,
    hasPhone: Boolean(has_contact_phone),
    hasWhatsapp: Boolean(has_whatsapp),
    categories: creator.creator_categories.map((c) => c.category).filter(Boolean),
    portfolio: portfolio ?? [],
    services: (services ?? []).map((s) => ({
      ...s,
      packages: [...s.packages]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((p) => ({
          ...p,
          package_options: [...p.package_options].sort((a, b) => a.sort_order - b.sort_order),
        })),
    })),
  };
});

export type CreatorPage = NonNullable<Awaited<ReturnType<typeof getCreatorPage>>>;

/** Portfolio images a creator linked to one service (published only, via RLS). */
export async function listServiceImages(serviceId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("service_portfolio_items")
    .select("item:portfolio_items(id, image_path, thumb_path, width, height, caption, status, deleted_at)")
    .eq("service_id", serviceId)
    .limit(24);
  if (error) throw queryFailed("listServiceImages", error);
  return (data ?? [])
    .map((r) => r.item)
    .filter((i): i is NonNullable<typeof i> => Boolean(i) && i!.status === "published" && !i!.deleted_at);
}

/** Whether the signed-in person has saved this creator. */
export async function isCreatorSaved(userId: string, creatorId: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const { count } = await supabase
    .from("saved_creators")
    .select("creator_id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("creator_id", creatorId);
  return (count ?? 0) > 0;
}

/** The signed-in person's saved creators that are still public, newest save first. */
export async function listSavedCreators(userId: string): Promise<CreatorCardData[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("saved_creators")
    .select(
      `created_at,
       creator:creator_profiles(id, slug, display_name, avatar_path, starting_price_inr, specialties, status, is_unclaimed,
         city:cities(name),
         creator_categories(category:categories(name)),
         portfolio_items(thumb_path, width, height, sort_order, status, deleted_at))`,
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw queryFailed("listSavedCreators", error);
  return (data ?? []).flatMap(({ creator: c }) => {
    if (!c || c.status !== "published") return [];
    const cover = c.portfolio_items
      .filter((i) => i.status === "published" && !i.deleted_at)
      .sort((a, b) => a.sort_order - b.sort_order)[0];
    return [
      {
        id: c.id,
        slug: c.slug,
        display_name: c.display_name,
        avatar_path: c.avatar_path,
        city_name: c.city?.name ?? null,
        starting_price_inr: c.starting_price_inr,
        categories: c.creator_categories
          .map((cc) => cc.category?.name)
          .filter((n): n is string => Boolean(n)),
        specialties: c.specialties,
        cover_path: cover?.thumb_path ?? null,
        cover_width: cover?.width ?? null,
        cover_height: cover?.height ?? null,
        is_unclaimed: c.is_unclaimed,
      },
    ];
  });
}
