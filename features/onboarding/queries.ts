import "server-only";
import { queryFailed } from "@/lib/supabase/query-error";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type Option = { id: string; name: string };

export async function listCities(): Promise<Option[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("cities")
    .select("id, name")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw queryFailed("listCities", error);
  return data ?? [];
}

export async function listCategories(): Promise<(Option & { slug: string })[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw queryFailed("listCategories", error);
  return data ?? [];
}

export async function listMyInterestIds(userId: string): Promise<string[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("user_interests").select("category_id").eq("user_id", userId);
  if (error) throw queryFailed("listMyInterestIds", error);
  return (data ?? []).map((r) => r.category_id);
}
