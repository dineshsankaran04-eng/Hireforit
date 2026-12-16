import Link from "next/link";
import { cn } from "@/lib/utils/cn";

/** A row of links that filter a list; the current one is marked for screen readers. */
export function FilterTabs({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string; current: boolean }[];
}) {
  return (
    <nav aria-label={label} className="flex w-fit flex-wrap gap-1 rounded-lg bg-surface-muted p-1">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.current ? "page" : undefined}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-bold focus-visible:outline-2",
            i.current ? "bg-surface shadow-sm" : "text-ink-500 hover:text-ink-800",
          )}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
