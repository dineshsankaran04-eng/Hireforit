import Link from "next/link";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ImageFrame } from "@/components/ui/image-frame";
import { Price } from "@/components/ui/price";
import { mediaUrl } from "@/lib/media/url";
import { cn } from "@/lib/utils/cn";
import type { CreatorCardData } from "../queries";

/**
 * A creator in search results and home rows. The whole card is one link.
 * `row`: on phones the card becomes a compact row (photo on the left), so a list of
 * results scans quickly with one thumb; from sm up it is the usual card.
 */
export function CreatorCard({
  creator,
  priority = false,
  row = false,
}: {
  creator: CreatorCardData;
  priority?: boolean;
  row?: boolean;
}) {
  const cover = mediaUrl(creator.cover_path);
  const avatar = mediaUrl(creator.avatar_path);
  return (
    <Link
      href={`/creator/${creator.slug}`}
      className={cn(
        "group pressable flex w-full overflow-hidden rounded-lg border border-line bg-surface transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-200",
        row ? "flex-row sm:flex-col" : "flex-col",
      )}
    >
      <div className={cn("relative overflow-hidden", row && "w-32 shrink-0 self-stretch sm:w-auto")}>
        {cover ? (
          <ImageFrame
            src={cover}
            alt=""
            ratio="4/3"
            className={cn(
              "rounded-none transition-[scale] duration-500 ease-out group-hover:scale-[1.03]",
              row && "max-sm:absolute max-sm:inset-0 max-sm:aspect-auto!",
            )}
            priority={priority}
          />
        ) : (
          <div
            className={cn("aspect-[4/3] bg-brand-50", row && "max-sm:aspect-auto max-sm:h-full")}
            aria-hidden
          />
        )}
      </div>
      <div className={cn("flex min-w-0 flex-1 flex-col gap-2 p-4", row && "max-sm:gap-1.5 max-sm:p-3")}>
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-50 font-bold text-brand-500",
              row && "max-sm:hidden",
            )}
          >
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- pre-resized image (see ImageFrame)
              <img src={avatar} alt="" className="size-full object-cover" loading="lazy" />
            ) : (
              creator.display_name.charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold group-hover:text-brand-600">
              {creator.display_name}
            </h3>
            <p className="truncate text-sm text-ink-500">{creator.categories.join(" · ")}</p>
          </div>
        </div>
        <div
          className={cn(
            "mt-auto flex flex-wrap items-center justify-between gap-2 text-sm",
            row && "max-sm:flex-col max-sm:items-start max-sm:gap-1",
          )}
        >
          <span className="inline-flex flex-wrap items-center gap-2">
            {creator.city_name ? (
              <span className="inline-flex items-center gap-1 text-ink-500">
                <MapPin className="size-4" aria-hidden /> {creator.city_name}
              </span>
            ) : null}
            {creator.is_unclaimed ? (
              <Badge tone="neutral" title="Listed from public information. Not yet claimed by the creator.">
                Unclaimed
              </Badge>
            ) : null}
          </span>
          {creator.starting_price_inr !== null ? (
            <Price amount={creator.starting_price_inr} format="short" />
          ) : null}
        </div>
      </div>
    </Link>
  );
}

/**
 * - `grid` (default): one column on phones, then 2/3/4-up.
 * - `rail`: a sideways, snapping row on phones (the next card peeks in), a grid from sm.
 * - `list`: compact rows on phones, a grid from sm.
 */
export function CreatorGrid({
  creators,
  label,
  layout = "grid",
}: {
  creators: CreatorCardData[];
  label: string;
  layout?: "grid" | "rail" | "list";
}) {
  return (
    <ul
      className={cn(
        "sm:grid sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4",
        layout === "rail"
          ? "rail -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0"
          : "grid grid-cols-1",
        layout === "list" ? "gap-3" : layout === "grid" ? "gap-4" : "",
      )}
      aria-label={label}
    >
      {creators.map((c, i) => (
        <li
          key={c.id}
          className={cn(
            "flex",
            layout === "rail" && "w-[78%] max-w-80 shrink-0 snap-start scroll-ml-4 sm:w-auto sm:max-w-none",
          )}
        >
          <CreatorCard creator={c} priority={i < 2} row={layout === "list"} />
        </li>
      ))}
    </ul>
  );
}
