"use server";

import { z } from "@/lib/config/zod";
import { getServerEnv } from "@/lib/config/server-env";
import { getCurrentAccount } from "@/lib/auth/session";
import { getClientIp } from "@/lib/security/request";
import { rateRules, withinRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { viewerHash } from "./viewer";

const input = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .max(40),
  event: z.enum(["profile_view", "portfolio_view"]),
});

/**
 * Counts a view of a public creator's profile or portfolio image. Called once by
 * the page in the browser (so prefetches and crawlers don't count). Owners
 * viewing their own page aren't counted. Never throws: analytics must not break
 * the page.
 */
export async function recordView(slug: string, event: "profile_view" | "portfolio_view"): Promise<void> {
  const parsed = input.safeParse({ slug, event });
  const { SUPABASE_SERVICE_ROLE_KEY } = getServerEnv();
  if (!parsed.success || !SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const supabase = await createSupabaseServerClient();
    const [{ data: creator }, account] = await Promise.all([
      supabase
        .from("creator_profiles")
        .select("id, owner_id")
        .eq("slug", parsed.data.slug)
        .eq("status", "published")
        .is("deleted_at", null)
        .maybeSingle(),
      getCurrentAccount(),
    ]);
    if (!creator || creator.owner_id === account?.id) return;
    const viewer = await viewerHash(SUPABASE_SERVICE_ROLE_KEY, account?.id ?? null);
    if (!viewer) return;
    if (!(await withinRateLimit(`views:${await getClientIp()}`, rateRules.viewsPerIp))) return;
    const { error } = await createSupabaseAdminClient().rpc("record_creator_view", {
      target: creator.id,
      event: parsed.data.event,
      viewer,
    });
    if (error) console.error("Recording a view failed", error.code);
  } catch (e) {
    console.error("Recording a view failed", e instanceof Error ? e.name : "unknown");
  }
}
