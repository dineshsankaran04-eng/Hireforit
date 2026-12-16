import "server-only";
import { requireAdmin } from "@/lib/auth/guards";
import { queryFailed } from "@/lib/supabase/query-error";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Admin reads. They run as the signed-in admin; the admin_* functions and RLS
 * check is_admin() in the database, so a non-admin gets an error, never data.
 * Each read also checks first, because Next.js renders a page alongside its
 * layout, so the layout's check alone doesn't stop the page's queries.
 */

export async function getAdminStats() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_stats").single();
  if (error) throw queryFailed("admin stats", error);
  return data;
}

export async function listReportGroups(onlyOpen: boolean) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_list_reports", { only_open: onlyOpen, max_items: 100 });
  if (error) throw queryFailed("reports", error);
  return data;
}

export const EXPERIENCE_FILTERS = ["all", "hidden", "published", "removed"] as const;
export type ExperienceFilter = (typeof EXPERIENCE_FILTERS)[number];

export async function listAdminExperiences(filter: ExperienceFilter) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_list_experiences", {
    status_filter: filter === "all" ? undefined : filter,
    max_items: 100,
  });
  if (error) throw queryFailed("experiences", error);
  return data;
}

export const USERS_PER_PAGE = 25;

export async function listUsers(search: string, page: number) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_list_users", {
    search: search || undefined,
    max_items: USERS_PER_PAGE,
    page_offset: (page - 1) * USERS_PER_PAGE,
  });
  if (error) throw queryFailed("users", error);
  return { users: data, total: data[0]?.total_count ?? 0 };
}

/** All categories and cities, switched-off ones included (admins can read them through RLS). */
export async function listReferenceData() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const [categories, cities] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, icon, sort_order, is_active")
      .order("sort_order")
      .order("name"),
    supabase
      .from("cities")
      .select("id, name, state, slug, sort_order, is_active")
      .order("sort_order")
      .order("name"),
  ]);
  if (categories.error) throw queryFailed("categories", categories.error);
  if (cities.error) throw queryFailed("cities", cities.error);
  return { categories: categories.data, cities: cities.data };
}

export const AUDIT_PAGE = 50;

export async function listAuditLog(page: number) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const from = (page - 1) * AUDIT_PAGE;
  const { data, error } = await supabase
    .from("admin_audit_logs")
    .select("id, action, target_type, target_id, before, after, note, created_at, admin:profiles(full_name)")
    .order("created_at", { ascending: false })
    .range(from, from + AUDIT_PAGE);
  if (error) throw queryFailed("audit log", error);
  return { entries: data.slice(0, AUDIT_PAGE), hasMore: data.length > AUDIT_PAGE };
}
