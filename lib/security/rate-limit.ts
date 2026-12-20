import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/config/server-env";

export type RateRule = { max: number; windowSeconds: number };

/** Limits used across the app. Tune here, in one place. */
export const rateRules = {
  loginPerEmail: { max: 5, windowSeconds: 15 * 60 },
  // Generous: Indian mobile networks put many people behind one IP (carrier NAT).
  loginPerIp: { max: 60, windowSeconds: 60 * 60 },
  verifyPerEmail: { max: 10, windowSeconds: 15 * 60 },
  creatorCreatePerUser: { max: 5, windowSeconds: 24 * 60 * 60 },
  uploadsPerUser: { max: 60, windowSeconds: 60 * 60 },
  contactRevealPerUser: { max: 30, windowSeconds: 60 * 60 },
  savesPerUser: { max: 120, windowSeconds: 60 * 60 },
  plansPerUser: { max: 60, windowSeconds: 60 * 60 },
  studioWritesPerUser: { max: 300, windowSeconds: 60 * 60 },
  experiencesPerUser: { max: 5, windowSeconds: 24 * 60 * 60 },
  experienceEditsPerUser: { max: 60, windowSeconds: 60 * 60 },
  reportsPerUser: { max: 20, windowSeconds: 24 * 60 * 60 },
  // Per IP, generous for carrier NAT; views are also counted once per viewer per day.
  viewsPerIp: { max: 600, windowSeconds: 60 * 60 },
  adminWritesPerUser: { max: 600, windowSeconds: 60 * 60 },
  // Claim or removal requests for unclaimed listings (removals need no sign-in, so per IP too).
  listingRequestsPerIp: { max: 10, windowSeconds: 24 * 60 * 60 },
} satisfies Record<string, RateRule>;

/**
 * Records a hit and returns true if the caller is within the limit.
 * Backed by a Postgres function only the server's service role can call.
 * Without a service-role key (local setups that haven't added it yet) limits are
 * skipped in development and enforced as "blocked" in production, so a missing
 * key can never silently switch protection off in production.
 */
/**
 * SHA-256 of a personal value (such as an email address) for use in a rate-limit key,
 * so the rate_limits table never stores the value itself (audit L4).
 */
export async function hashForKey(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value.trim().toLowerCase()));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function withinRateLimit(bucket: string, rule: RateRule): Promise<boolean> {
  const { SUPABASE_SERVICE_ROLE_KEY } = getServerEnv();
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    if (process.env.NODE_ENV === "production") {
      console.error("Rate limiting unavailable: SUPABASE_SERVICE_ROLE_KEY is not set");
      return false;
    }
    return true;
  }
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.rpc("rate_limit_hit", {
    bucket: bucket.slice(0, 200),
    max_hits: rule.max,
    window_seconds: rule.windowSeconds,
  });
  if (error) {
    console.error("Rate limit check failed", error.code);
    return process.env.NODE_ENV !== "production";
  }
  return data === true;
}
