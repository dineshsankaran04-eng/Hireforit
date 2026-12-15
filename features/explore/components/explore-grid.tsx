import Link from "next/link";
import { ImageFrame } from "@/components/ui/image-frame";
import { mediaUrl } from "@/lib/media/url";
import { cn } from "@/lib/utils/cn";
import { COLUMN_COUNTS, distribute, type FeedItem } from "../masonry";

const VISIBLE: Record<(typeof COLUMN_COUNTS)[number], string> = {
  2: "md:hidden",
  3: "hidden md:flex xl:hidden",
  4: "hidden xl:flex",
};

const SIZES: Record<(typeof COLUMN_COUNTS)[number], string> = {
  2: "50vw",
  3: "33vw",
  4: "25vw",
};

export function altText(item: Pick<FeedItem, "caption" | "creator_name">) {
  return item.caption ?? `Work by ${item.creator_name}`;
}

/**
 * Masonry of feed images. Each breakpoint gets its own column layout, worked out
 * from the stored image sizes, so the page is laid out before any script runs
 * and loading more never reshuffles what is already on screen. Only the layout
 * for the current width is displayed; hidden copies don't load their lazy images,
 * and eager ones share URLs across layouts, so each image downloads once.
 */
export function ExploreGrid({
  items,
  label,
  eager = 0,
}: {
  items: FeedItem[];
  label: string;
  /** How many of the first items load straight away (the top of the feed). */
  eager?: number;
}) {
  const eagerIds = new Set(items.slice(0, eager).map((i) => i.id));
  return (
    <>
      {COLUMN_COUNTS.map((count) => (
        <div key={count} className={cn("flex gap-3", VISIBLE[count])} role="list" aria-label={label}>
          {distribute(items, count).map((column, c) => (
            <div key={c} className="flex min-w-0 flex-1 flex-col gap-3">
              {column.map((item) => (
                <div key={item.id} role="listitem">
                  <Link
                    href={`/explore/${item.id}`}
                    scroll={false}
                    className="group flex flex-col gap-1.5 rounded-lg"
                  >
                    <ImageFrame
                      src={mediaUrl(item.thumb_path)!}
                      alt={altText(item)}
                      width={item.width}
                      height={item.height}
                      sizes={SIZES[count]}
                      priority={eagerIds.has(item.id)}
                      className="transition-opacity group-hover:opacity-90"
                    />
                    <span className="truncate text-sm text-ink-500">{item.creator_name}</span>
                  </Link>
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
