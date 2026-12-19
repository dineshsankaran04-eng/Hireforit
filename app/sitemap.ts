import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { absoluteUrl } from "@/lib/config/site-url";
import { getPublicEnv } from "@/lib/config/env";
import type { Database } from "@/types/database";

/** Rebuilt at most once an hour. */
export const revalidate = 3600;

/**
 * Public pages for search engines: home, categories, published creators and their
 * published services. Read with the public key, so RLS limits it to public rows.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const env = getPublicEnv();
  const supabase = createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });
  const [{ data: categories }, { data: creators }] = await Promise.all([
    supabase.from("categories").select("slug").eq("is_active", true),
    supabase
      .from("creator_profiles")
      .select("slug, updated_at, services(slug, status, deleted_at, updated_at)")
      .eq("status", "published")
      .is("deleted_at", null)
      .limit(5000),
  ]);

  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/explore"), changeFrequency: "daily", priority: 0.8 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/terms"), changeFrequency: "yearly", priority: 0.2 },
    ...(categories ?? []).map((c) => ({
      url: absoluteUrl(`/category/${c.slug}`),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...(creators ?? []).flatMap((c) => [
      { url: absoluteUrl(`/creator/${c.slug}`), lastModified: c.updated_at, priority: 0.7 },
      ...c.services
        .filter((s) => s.status === "published" && !s.deleted_at)
        .map((s) => ({
          url: absoluteUrl(`/creator/${c.slug}/services/${s.slug}`),
          lastModified: s.updated_at,
          priority: 0.6,
        })),
    ]),
  ];
}
