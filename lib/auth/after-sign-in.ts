import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { safeNextPath } from "./safe-next";

/**
 * Where to send someone right after they sign in: new people complete the short
 * onboarding first, everyone else returns to the page (and action) they came from.
 */
export async function pathAfterSignIn(
  supabase: SupabaseClient<Database>,
  userId: string,
  next: string,
): Promise<string> {
  const target = safeNextPath(next);
  const { data } = await supabase.from("profiles").select("onboarded_at").eq("id", userId).maybeSingle();
  return data?.onboarded_at ? target : `/onboarding?next=${encodeURIComponent(target)}`;
}
