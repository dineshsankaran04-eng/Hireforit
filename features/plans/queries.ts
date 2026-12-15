import "server-only";
import { queryFailed } from "@/lib/supabase/query-error";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PlanSnapshot } from "./estimate";

export async function listMyPlans(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("saved_plans")
    .select("id, package_id, event_date, notes, estimated_total_inr, snapshot, shared_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw queryFailed("listMyPlans", error);
  return (data ?? []).map((p) => ({ ...p, snapshot: p.snapshot as PlanSnapshot }));
}

export type MyPlan = Awaited<ReturnType<typeof listMyPlans>>[number];
