"use client";

import Link from "next/link";
import { LayoutDashboard, LogOut, User } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { loginHref } from "@/lib/auth/safe-next";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useClientSession } from "../use-session";

/** Header account control: "Sign in" for visitors, a menu for signed-in people. */
export function AccountMenu() {
  const session = useClientSession();
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, startSignOut] = useTransition();

  // Signs out in the browser so the header updates at once, then reloads server
  // data. (A <form> inside the menu never submitted: choosing an item closes and
  // unmounts the menu before the form can post.)
  function handleSignOut(event: Event) {
    event.preventDefault();
    startSignOut(async () => {
      await createSupabaseBrowserClient().auth.signOut();
      router.replace("/");
      router.refresh();
    });
  }

  if (session.status !== "signed-in") {
    return (
      <Button
        asChild
        size="sm"
        variant="primary"
        className={session.status === "loading" ? "invisible" : undefined}
      >
        <Link href={loginHref(pathname)}>Sign in</Link>
      </Button>
    );
  }

  const initial = (session.email ?? "?").charAt(0).toUpperCase();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="grid size-10 place-items-center rounded-full bg-brand-500 font-bold text-white"
        >
          {initial}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {session.email ? <p className="truncate px-3 py-2 text-xs text-ink-500">{session.email}</p> : null}
        <DropdownMenuItem asChild>
          <Link href="/account">
            <User /> Your account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/studio">
            <LayoutDashboard /> Creator studio
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleSignOut} disabled={signingOut}>
          <LogOut /> {signingOut ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
