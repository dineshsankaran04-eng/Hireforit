"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

/**
 * A plain <img> that eases in once its bytes arrive, so photos appear smoothly
 * over the grey frame on slow mobile data instead of painting line by line.
 * Images that are already in the cache, and pages without JavaScript, show at once.
 */
export function FadeImage({
  className,
  onLoad,
  fade = true,
  ...props
}: React.ComponentProps<"img"> & {
  /** Off for above-the-fold images, which should paint as early as possible. */
  fade?: boolean;
}) {
  const ref = React.useRef<HTMLImageElement>(null);
  const [state, setState] = React.useState<"idle" | "loading" | "done">("idle");

  React.useEffect(() => {
    const img = ref.current;
    if (fade && img && !img.complete) setState("loading");
  }, [fade]);

  return (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- pre-resized image; alt comes from props
    <img
      ref={ref}
      {...props}
      onLoad={(e) => {
        setState("done");
        onLoad?.(e);
      }}
      onError={() => setState("done")}
      className={cn(
        "transition-[opacity,filter] duration-300 ease-out",
        state === "loading" && "opacity-0 blur-sm",
        className,
      )}
    />
  );
}
