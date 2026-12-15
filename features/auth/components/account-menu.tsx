"use client";

import Link from "next/link";
import { Bell, ClipboardList, Heart, LayoutDashboard, LogOut, User } from "lucide-react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { loginHref } from "@/lib/auth/safe-next";
import { useClientSession } from "../use-session";
import { useSignOut } from "../use-sign-out";

/** Header account control: "Sign in" for visitors, a menu for signed-in people. */
export function AccountMenu() {
  const session = useClientSession();
  const { signOut, pending: signingOut } = useSignOut();
  const pathname = usePathname();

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
          <Link href="/saved">
            <Heart /> Saved
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/plans">
            <ClipboardList /> My plans
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/notifications">
            <Bell /> Notifications
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/studio">
            <LayoutDashboard /> Creator studio
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {/* onSelect, not a <form>: the menu unmounts on select, which would cancel a form submit. */}
        <DropdownMenuItem disabled={signingOut} onSelect={signOut}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
