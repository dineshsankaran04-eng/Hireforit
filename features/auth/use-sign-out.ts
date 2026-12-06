"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { signOut } from "./actions";

/**
 * Signs out on the server (revokes the session, clears cookies), then clears the
 * browser client's copy so the header's account menu switches to "Sign in" at once,
 * and finally re-renders the home page without the session.
 */
export function useSignOut() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = () =>
    startTransition(async () => {
      await signOut();
      await createSupabaseBrowserClient().auth.signOut({ scope: "local" });
      router.replace("/");
      router.refresh();
    });
  return { signOut: run, pending };
}
