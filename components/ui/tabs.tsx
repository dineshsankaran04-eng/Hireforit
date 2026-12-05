"use client";

import * as React from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn } from "@/lib/utils/cn";

export const Tabs = TabsPrimitive.Root;

/** Pill tabs, e.g. "Past work / About studio" on a creator profile. */
export function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn("flex gap-2", className)} {...props} />;
}

export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "h-10 flex-1 rounded-full border border-line px-4 text-sm font-semibold text-ink-800 transition-colors hover:bg-surface-muted data-[state=active]:border-ink-900 data-[state=active]:bg-ink-900 data-[state=active]:text-white md:flex-none",
        className,
      )}
      {...props}
    />
  );
}

export const TabsContent = TabsPrimitive.Content;
