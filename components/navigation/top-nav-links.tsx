"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import { isActive, primaryNav } from "./nav-items";

export function TopNavLinks() {
  const pathname = usePathname();
  return (
    <ul className="flex items-center gap-1">
      {primaryNav
        .filter((item) => item.href !== "/account")
        .map(({ href, label }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                  active ? "bg-brand-50 text-brand-700" : "text-ink-800 hover:bg-surface-muted",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
    </ul>
  );
}
