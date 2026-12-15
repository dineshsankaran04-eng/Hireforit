"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { loadExplorePage } from "../actions";
import type { FeedItem } from "../masonry";
import { ExploreGrid } from "./explore-grid";

type ExploreFeedProps = {
  initialItems: FeedItem[];
  initialCursor: string | null;
  category?: string;
};

/**
 * Infinite scroll over the server-rendered first page. Without JavaScript, the
 * "More" link opens the next page instead.
 */
export function ExploreFeed({ initialItems, initialCursor, category }: ExploreFeedProps) {
  const [items, setItems] = React.useState(initialItems);
  const [cursor, setCursor] = React.useState(initialCursor);
  const [failed, setFailed] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const sentinel = React.useRef<HTMLDivElement>(null);

  const loadMore = React.useCallback(() => {
    if (!cursor || pending) return;
    startTransition(async () => {
      try {
        const page = await loadExplorePage(category, cursor);
        setItems((current) => {
          const seen = new Set(current.map((i) => i.id));
          return [...current, ...page.items.filter((i) => !seen.has(i.id))];
        });
        setCursor(page.nextCursor);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });
  }, [category, cursor, pending]);

  React.useEffect(() => {
    const node = sentinel.current;
    if (!node || !cursor || failed) return;
    const observer = new IntersectionObserver((entries) => entries[0]?.isIntersecting && loadMore(), {
      rootMargin: "800px 0px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [cursor, failed, loadMore]);

  const nextHref = cursor
    ? `/explore?${new URLSearchParams({ ...(category ? { category } : {}), cursor }).toString()}`
    : null;

  return (
    <div className="flex flex-col gap-6">
      <ExploreGrid items={items} label="Explore" eager={4} />
      <div ref={sentinel} className="flex min-h-12 items-center justify-center" aria-live="polite">
        {pending ? (
          <span className="inline-flex items-center gap-2 text-sm text-ink-500">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Loading more
          </span>
        ) : failed ? (
          <button type="button" onClick={loadMore} className={buttonVariants({ variant: "secondary" })}>
            Couldn&apos;t load more. Try again
          </button>
        ) : nextHref ? (
          <Link
            href={nextHref}
            onClick={(e) => {
              e.preventDefault();
              loadMore();
            }}
            className={buttonVariants({ variant: "secondary" })}
          >
            Show more
          </Link>
        ) : items.length > 0 ? (
          <p className="text-sm text-ink-500">You&apos;ve seen everything for now.</p>
        ) : null}
      </div>
    </div>
  );
}
