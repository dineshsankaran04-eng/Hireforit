"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

/**
 * Sticky header that slides away while you scroll down a page on a phone and comes
 * back as soon as you scroll up, giving photos the full screen. From lg up it stays put.
 * Keyboard focus inside the header always brings it back.
 */
export function ScrollAwareHeader({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const [hidden, setHidden] = React.useState(false);

  React.useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - last;
        if (Math.abs(delta) < 6) return;
        setHidden(delta > 0 && y > 96);
        last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header
      data-hidden={hidden || undefined}
      onFocus={() => setHidden(false)}
      className={cn(
        "transition-transform duration-300 ease-out data-hidden:-translate-y-full lg:data-hidden:translate-y-0",
        className,
      )}
    >
      {children}
    </header>
  );
}
