"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

/**
 * On phones and tablets, keeps WhatsApp and Call within thumb reach once the
 * profile's own contact buttons have scrolled off the top. It slides up above
 * the bottom tab bar and slides away again when the header buttons come back.
 */
export function StickyContactBar({
  watchId,
  name,
  price,
  children,
}: {
  /** id of the element holding the profile's contact buttons. */
  watchId: string;
  name: string;
  price?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [shown, setShown] = React.useState(false);
  // The buttons mount the first time the bar is needed, so the page has one set until then.
  const [mounted, setMounted] = React.useState(false);
  if (shown && !mounted) setMounted(true);

  React.useEffect(() => {
    const target = document.getElementById(watchId);
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setShown(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [watchId]);

  return (
    <div
      role="region"
      aria-label={`Contact ${name}`}
      inert={!shown}
      className={cn(
        "fixed inset-x-0 bottom-[calc(var(--nav-bottom-height)+env(safe-area-inset-bottom))] z-30 border-t border-line bg-surface/95 px-4 py-2.5 backdrop-blur lg:hidden",
        "transition-[translate,opacity] duration-300 ease-out",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0",
      )}
    >
      <div className="mx-auto flex max-w-xl items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-ink-900">{name}</p>
          {price ? <div className="truncate text-xs text-ink-500">{price}</div> : null}
        </div>
        {mounted ? children : null}
      </div>
    </div>
  );
}
