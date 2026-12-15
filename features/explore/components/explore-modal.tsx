"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent } from "@/components/ui/dialog";

/** The image detail over the feed. Closing goes back, so the feed keeps its place. */
export function ExploreModal({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <Dialog defaultOpen onOpenChange={(open) => !open && router.back()}>
      <DialogContent aria-describedby={undefined} className="pt-14 md:max-h-[92dvh] md:max-w-5xl md:pt-6">
        {children}
      </DialogContent>
    </Dialog>
  );
}
