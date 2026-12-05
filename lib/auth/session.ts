import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SessionUser = {
  id: string;
  email: string | null;
};

/**
 * Returns the signed-in user verified by Supabase, or null for visitors.
 * Always use this (never a value sent by the browser) to decide who is acting.
 * Full role checks (creator, admin, suspended) are added in Milestone 2.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}
