import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * A creator's public page. Visitors only get published profiles (RLS); the owner
 * also gets their own draft, shown as a preview. Phone numbers are not selected
 * here: they are handed out one at a time by `revealContact` after sign-in.
 */
export const getCreatorPage = cache(async (slug: string) => {
  const supabase = await createSupabaseServerClient();
  const { data: creator } = await supabase
    .from("creator_profiles")
    .select(
      `id, owner_id, display_name, slug, bio, avatar_path, starting_price_inr, specialties, status,
       contact_phone, whatsapp_phone,
       city:cities(name),
       creator_categories(category:categories(name, slug))`,
    )
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();
  if (!creator) return null;

  const [{ data: portfolio }, { data: services }] = await Promise.all([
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

  const { contact_phone, whatsapp_phone, ...rest } = creator;
  return {
    ...rest,
    hasPhone: Boolean(contact_phone),
    hasWhatsapp: Boolean(whatsapp_phone),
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
