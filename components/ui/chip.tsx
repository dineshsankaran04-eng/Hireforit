"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

type ChipProps = Omit<React.ComponentProps<"button">, "onChange"> & {
  selected?: boolean;
  /** "filter": grey pill (search). "interest": purple pill that turns amber when picked (onboarding). */
  look?: "filter" | "interest";
  onSelectedChange?: (selected: boolean) => void;
};

export function Chip({
  selected = false,
  look = "filter",
  onSelectedChange,
  className,
  onClick,
  ...props
}: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={(e) => {
        onClick?.(e);
        onSelectedChange?.(!selected);
      }}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-[color,background-color,box-shadow,scale] duration-150 ease-out active:scale-[0.96]",
        look === "filter" &&
          (selected ? "bg-ink-900 text-white" : "bg-surface-muted text-ink-800 hover:bg-line"),
        look === "interest" &&
          (selected
            ? "bg-accent-500 text-ink-900"
            : "bg-surface text-ink-900 ring-1 ring-line hover:ring-brand-200"),
        className,
      )}
      {...props}
    />
  );
}
