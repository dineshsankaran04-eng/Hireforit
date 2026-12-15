import "server-only";
import { queryFailed } from "@/lib/supabase/query-error";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Studio reads. They run as the signed-in creator, so RLS limits every query to
 * their own rows; the creator id comes from the verified session, never the browser.
 */

export async function getMyCreatorProfile(creatorId: string) {
  const supabase = await createSupabaseServerClient();
  const [{ data: profile }, { data: categories }, { data: gaps }, { data: contact }] = await Promise.all([
    supabase
      .from("creator_profiles")
      .select(
        "id, display_name, slug, bio, city_id, starting_price_inr, specialties, avatar_path, status, published_at",
      )
      .eq("id", creatorId)
      .single(),
    supabase.from("creator_categories").select("category_id").eq("creator_id", creatorId),
    supabase.rpc("creator_publish_gaps", { target: creatorId }),
    // Phone numbers are not readable through table selects (Milestone 4); the owner reads them here.
    supabase.rpc("my_creator_contact").maybeSingle(),
  ]);
  if (!profile) return null;
  return {
    ...profile,
    contact_phone: contact?.contact_phone ?? null,
    whatsapp_phone: contact?.whatsapp_phone ?? null,
    categoryIds: (categories ?? []).map((c) => c.category_id),
    gaps: (gaps ?? []) as PublishGap[],
  };
}

export type PublishGap =
  "photo" | "intro" | "city" | "contact" | "price" | "category" | "portfolio" | "service";

export async function listMyPortfolio(creatorId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("portfolio_items")
    .select("id, image_path, thumb_path, width, height, caption, sort_order, status")
    .eq("creator_id", creatorId)
    .is("deleted_at", null)
    .order("sort_order")
    .order("created_at");
  if (error) throw queryFailed("listMyPortfolio", error);
  return data ?? [];
}

export async function listMyServices(creatorId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("services")
    .select("id, name, slug, starting_price_inr, status, cover_path, packages(count)")
    .eq("creator_id", creatorId)
    .is("deleted_at", null)
    .order("sort_order")
    .order("created_at");
  if (error) throw queryFailed("listMyServices", error);
  return (data ?? []).map((s) => ({ ...s, packageCount: s.packages[0]?.count ?? 0 }));
}

export async function getMyService(creatorId: string, serviceId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("services")
    .select(
      `id, name, slug, description, starting_price_inr, duration_minutes, status, cover_path,
       packages(id, name, price_inr, inclusions, sort_order,
         package_options(id, kind, label, price_delta_inr, is_default, sort_order)),
       service_portfolio_items(portfolio_item_id)`,
    )
    .eq("id", serviceId)
    .eq("creator_id", creatorId)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw queryFailed("getMyService", error);
  if (!data) return null;
  const packages = [...data.packages]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((p) => ({
      ...p,
      package_options: [...p.package_options].sort((a, b) => a.sort_order - b.sort_order),
    }));
  return { ...data, packages, linkedImageIds: data.service_portfolio_items.map((l) => l.portfolio_item_id) };
}
