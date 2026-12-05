"use client";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SignInPanel } from "./sign-in-panel";

type SignInDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where to return after signing in, usually the current page plus an intent. */
  next: string;
  reason?: string;
};

export function SignInDialog({ open, onOpenChange, next, reason }: SignInDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Sign in to continue</DialogTitle>
        <DialogDescription>
          {reason ?? "Sign in to contact creators, save favourites and share experiences."}
        </DialogDescription>
        <SignInPanel next={next} />
      </DialogContent>
    </Dialog>
  );
}
