import * as React from "react";
import { cn } from "@/lib/utils/cn";

/** Centres content with the standard gutters: 16px mobile, 32px desktop, max 1280px. */
export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 lg:px-8", className)} {...props} />;
}
