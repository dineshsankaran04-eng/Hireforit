import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type Account = {
  id: string;
  email: string | null;
  fullName: string | null;
  cityId: string | null;
  isAdmin: boolean;
  status: "active" | "suspended";
  onboarded: boolean;
  creator: { id: string; slug: string; displayName: string; status: string } | null;
};

/**
 * The signed-in person, verified with Supabase Auth on the server, plus their
 * profile and creator profile. Returns null for visitors. Cached per request.
 * Never trust a user id or role sent from the browser; always use this.
 */
export const getCurrentAccount = cache(async (): Promise<Account | null> => {
  const supabase = await createSupabaseServerClient();
  const { data: auth, error } = await supabase.auth.getUser();
  if (error || !auth.user) return null;

  const [{ data: profile }, { data: creator }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, city_id, is_admin, status, onboarded_at")
      .eq("id", auth.user.id)
      .maybeSingle(),
    supabase
      .from("creator_profiles")
      .select("id, slug, display_name, status")
      .eq("owner_id", auth.user.id)
      .is("deleted_at", null)
      .maybeSingle(),
  ]);

  return {
    id: auth.user.id,
    email: auth.user.email ?? null,
    fullName: profile?.full_name ?? null,
    cityId: profile?.city_id ?? null,
    isAdmin: profile?.is_admin === true && profile.status === "active",
    status: profile?.status === "suspended" ? "suspended" : "active",
    onboarded: Boolean(profile?.onboarded_at),
    creator: creator
      ? { id: creator.id, slug: creator.slug, displayName: creator.display_name, status: creator.status }
      : null,
  };
});
