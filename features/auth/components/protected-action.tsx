"use client";

import * as React from "react";
import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useClientSession } from "../use-session";
import { SignInDialog } from "./sign-in-dialog";

type ProtectedActionProps = {
  /** Runs only when signed in. */
  onAction: () => void;
  /**
   * Optional intent added to the return URL (e.g. "save:<creatorId>"), so the
   * page can finish the action after sign-in. Pages read it from ?intent=.
   */
  intent?: string;
  reason?: string;
  children: (props: { onClick: () => void; disabled: boolean }) => React.ReactNode;
};

/**
 * Wraps a button that needs an account (save, contact, share an experience).
 * Visitors see the sign-in dialog instead, and come back to the same page.
 * The server action behind the button checks the account again.
 */
export function ProtectedAction({ onAction, intent, reason, children }: ProtectedActionProps) {
  const session = useClientSession();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const params = new URLSearchParams(searchParams.toString());
  params.delete("intent");
  if (intent) params.set("intent", intent);
  const query = params.toString();
  const next = `${pathname}${query ? `?${query}` : ""}`;

  return (
    <>
      {children({
        disabled: session.status === "loading",
        onClick: () => (session.status === "signed-in" ? onAction() : setOpen(true)),
      })}
      <SignInDialog open={open} onOpenChange={setOpen} next={next} reason={reason} />
    </>
  );
}
