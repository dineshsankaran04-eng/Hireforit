import "server-only";
import { queryFailed } from "@/lib/supabase/query-error";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { Period } from "./period";

export type DailyViews = { day: string; views: number };

/** The signed-in creator's own numbers. RLS and the function limit it to their profile. */
export async function getCreatorStats(days: Period) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("creator_stats", { days }).maybeSingle();
  if (error) throw queryFailed("creator stats", error);
  if (!data) return null;
  return { ...data, daily: (Array.isArray(data.daily) ? data.daily : []) as DailyViews[] };
}
