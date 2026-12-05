"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import { adminNav, isActive, studioNav } from "./nav-items";

const navs = {
  studio: { items: studioNav, label: "Studio", rootHref: "/studio" },
  admin: { items: adminNav, label: "Admin", rootHref: "/admin" },
} as const;

/** Which dashboard's menu to show. A key is passed (not the list) because icons can't cross from server to client. */
type SideNavProps = { area: keyof typeof navs };

/**
 * Dashboard navigation for Studio and Admin.
 * Desktop: vertical side bar. Mobile/tablet: horizontally scrolling pill row.
 */
export function SideNav({ area }: SideNavProps) {
  const { items, label, rootHref } = navs[area];
  const pathname = usePathname();
  return (
    <nav aria-label={label}>
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
        {items.map(({ href, label: text, icon: Icon }) => {
          const active = isActive(pathname, href, href === rootHref);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors lg:rounded-md",
                  active
                    ? "bg-brand-500 text-white"
                    : "bg-surface-muted text-ink-800 hover:bg-line lg:bg-transparent lg:hover:bg-surface-muted",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {text}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
