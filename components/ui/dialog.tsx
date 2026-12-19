"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

/**
 * Centred dialog on desktop, bottom sheet on mobile (docs/DESIGN_SYSTEM.md).
 * The sheet slides up from the bottom edge; the desktop dialog scales in from the centre.
 */
export function DialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink-900/50 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 flex max-h-[90dvh] flex-col gap-4 overflow-y-auto bg-surface p-6 shadow-lg",
          "inset-x-0 bottom-0 overscroll-contain rounded-t-xl pb-[max(1.5rem,env(safe-area-inset-bottom))]",
          "data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in",
          "md:inset-auto md:top-1/2 md:left-1/2 md:w-full md:max-w-lg md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl",
          "md:data-[state=closed]:animate-pop-out md:data-[state=open]:animate-pop-in",
          className,
        )}
        {...props}
      >
        <span aria-hidden className="mx-auto -mt-3 mb-1 h-1 w-10 shrink-0 rounded-full bg-line md:hidden" />
        {children}
        <DialogPrimitive.Close
          className="absolute top-4 right-4 grid size-9 place-items-center rounded-full text-ink-500 hover:bg-surface-muted"
          aria-label="Close"
        >
          <X className="size-5" aria-hidden />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn("pr-10 text-xl font-bold", className)} {...props} />;
}

export function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description className={cn("text-ink-500", className)} {...props} />;
}
