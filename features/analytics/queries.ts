import "server-only";
import { queryFailed } from "@/lib/supabase/query-error";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];

export function parsePeriod(value: unknown): Period {
  const n = Number(value);
  return (PERIODS as readonly number[]).includes(n) ? (n as Period) : 30;
}

export type DailyViews = { day: string; views: number };

/** The signed-in creator's own numbers. RLS and the function limit it to their profile. */
export async function getCreatorStats(days: Period) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("creator_stats", { days }).maybeSingle();
  if (error) throw queryFailed("creator stats", error);
  if (!data) return null;
  return { ...data, daily: (Array.isArray(data.daily) ? data.daily : []) as DailyViews[] };
}
