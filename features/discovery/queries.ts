import "server-only";
import { cache } from "react";
import { queryFailed } from "@/lib/supabase/query-error";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PAGE_SIZE, type SearchFilters, type Sort } from "./params";

/** Discovery reads. All go through database functions that only return published creators. */

export type CreatorCardData = {
  id: string;
  slug: string;
  display_name: string;
  avatar_path: string | null;
  city_name: string | null;
  starting_price_inr: number | null;
  categories: string[];
  specialties: string[];
  cover_path: string | null;
  cover_width: number | null;
  cover_height: number | null;
  /** Listed from public information; the creator hasn't joined yet. */
  is_unclaimed: boolean;
};

type CreatorQuery = {
  q?: string;
  matchAll?: boolean;
  categories?: string[];
  city?: string;
  maxPrice?: number;
  specialty?: string;
  sort?: Sort;
  limit?: number;
  offset?: number;
};

async function queryCreators(query: CreatorQuery): Promise<{ items: CreatorCardData[]; total: number }> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("search_creators", {
    q: query.q,
    match_all: query.matchAll ?? true,
    category_slugs: query.categories,
    city_slug: query.city,
    max_price: query.maxPrice,
    specialty: query.specialty,
    sort: query.sort ?? (query.q ? "relevance" : "popular"),
    page_size: query.limit ?? PAGE_SIZE,
    page_offset: query.offset ?? 0,
  });
  if (error) throw queryFailed("search_creators", error);
  const rows = data ?? [];
  return {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- drop the count from each card
    items: rows.map(({ total_count, ...card }) => card),
    total: rows[0]?.total_count ?? 0,
  };
}

export type SearchResult = {
  items: CreatorCardData[];
  total: number;
  page: number;
  pageCount: number;
  /** True when nothing matched every word, so results match any word instead. */
  relaxed: boolean;
};

export async function searchCreators(filters: SearchFilters): Promise<SearchResult> {
  const base: CreatorQuery = {
    q: filters.q,
    categories: filters.category ? [filters.category] : undefined,
    city: filters.city,
    maxPrice: filters.max,
    specialty: filters.specialty,
    sort: filters.sort,
    offset: (filters.page - 1) * PAGE_SIZE,
  };
  let result = await queryCreators(base);
  let relaxed = false;
  if (result.total === 0 && filters.q && filters.q.trim().includes(" ")) {
    result = await queryCreators({ ...base, matchAll: false });
    relaxed = result.total > 0;
  }
  return {
    ...result,
    page: filters.page,
    pageCount: Math.max(1, Math.ceil(result.total / PAGE_SIZE)),
    relaxed,
  };
}

export const listCreators = (query: CreatorQuery) => queryCreators(query).then((r) => r.items);

export type CategoryData = { id: string; name: string; slug: string; icon: string | null };

export const listCategoryLinks = cache(async (): Promise<CategoryData[]> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, icon")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw queryFailed("listCategoryLinks", error);
  return data ?? [];
});

export const listCityLinks = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("cities")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw queryFailed("listCityLinks", error);
  return data ?? [];
});

export const listSpecialties = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("popular_specialties", { max_items: 30 });
  if (error) throw queryFailed("listSpecialties", error);
  return (data ?? []).map((r) => r.specialty);
});

export async function listPopularWork(limit = 12) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("popular_work", { max_items: limit });
  if (error) throw queryFailed("listPopularWork", error);
  return data ?? [];
}

export async function listFeaturedServices(limit = 8) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("featured_services", { max_items: limit });
  if (error) throw queryFailed("listFeaturedServices", error);
  return data ?? [];
}

export async function listInterestSlugs(userId: string): Promise<string[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("user_interests")
    .select("category:categories(slug)")
    .eq("user_id", userId);
  if (error) throw queryFailed("listInterestSlugs", error);
  return (data ?? []).map((r) => r.category?.slug).filter((s): s is string => Boolean(s));
}
