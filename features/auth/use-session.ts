"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type ClientSession =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "signed-in"; userId: string; email: string | null };

/**
 * Whether someone is signed in, for UI only (showing "Sign in" vs the account menu).
 * Never use this for permission decisions; the server checks again.
 */
export function useClientSession(): ClientSession {
  const [session, setSession] = useState<ClientSession>({ status: "loading" });

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let active = true;
    // getSession reads the cookie locally (no network call), which is enough for
    // choosing what the header shows; the server verifies the session itself.
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = data.session?.user;
      setSession(
        user ? { status: "signed-in", userId: user.id, email: user.email ?? null } : { status: "signed-out" },
      );
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(
        s?.user
          ? { status: "signed-in", userId: s.user.id, email: s.user.email ?? null }
          : { status: "signed-out" },
      );
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return session;
}
