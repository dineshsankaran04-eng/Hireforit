"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import { isActive, primaryNav } from "./nav-items";

/**
 * Mobile and tablet primary navigation. Hidden from the lg breakpoint, where the top bar takes over.
 * The current tab sits on a lilac pill that grows in when you switch tabs.
 */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid h-(--nav-bottom-height) max-w-xl grid-cols-4">
        {primaryNav.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex h-full flex-col items-center justify-center gap-1 text-xs font-medium",
                  active ? "text-brand-600" : "text-ink-500",
                )}
              >
                <span className="relative grid h-8 w-14 place-items-center transition-[scale] duration-150 ease-out group-active:scale-90">
                  {active ? (
                    <span aria-hidden className="absolute inset-0 animate-pop-in rounded-full bg-brand-100" />
                  ) : null}
                  <Icon className="relative size-5" aria-hidden strokeWidth={active ? 2.5 : 2} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
