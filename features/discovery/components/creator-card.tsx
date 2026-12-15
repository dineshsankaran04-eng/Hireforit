import Link from "next/link";
import { MapPin } from "lucide-react";
import { ImageFrame } from "@/components/ui/image-frame";
import { Price } from "@/components/ui/price";
import { mediaUrl } from "@/lib/media/url";
import type { CreatorCardData } from "../queries";

/** A creator in search results and home rows. The whole card is one link. */
export function CreatorCard({ creator, priority = false }: { creator: CreatorCardData; priority?: boolean }) {
  const cover = mediaUrl(creator.cover_path);
  const avatar = mediaUrl(creator.avatar_path);
  return (
    <Link
      href={`/creator/${creator.slug}`}
      className="group flex w-full flex-col overflow-hidden rounded-lg border border-line bg-surface transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-200"
    >
      {cover ? (
        <ImageFrame src={cover} alt="" ratio="4/3" className="rounded-none" priority={priority} />
      ) : (
        <div className="aspect-[4/3] bg-brand-50" aria-hidden />
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-50 font-bold text-brand-500">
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
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-sm">
          {creator.city_name ? (
            <span className="inline-flex items-center gap-1 text-ink-500">
              <MapPin className="size-4" aria-hidden /> {creator.city_name}
            </span>
          ) : (
            <span />
          )}
          {creator.starting_price_inr !== null ? (
            <Price amount={creator.starting_price_inr} format="short" />
          ) : null}
        </div>
      </div>
    </Link>
  );
}

export function CreatorGrid({ creators, label }: { creators: CreatorCardData[]; label: string }) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label={label}>
      {creators.map((c, i) => (
        <li key={c.id} className="flex">
          <CreatorCard creator={c} priority={i < 2} />
        </li>
      ))}
    </ul>
  );
}
