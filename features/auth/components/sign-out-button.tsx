"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSignOut } from "../use-sign-out";

export function SignOutButton({ variant = "ghost" }: { variant?: "ghost" | "secondary" }) {
  const { signOut, pending } = useSignOut();
  return (
    <Button type="button" variant={variant} loading={pending} onClick={signOut}>
      <LogOut /> Sign out
    </Button>
  );
}
