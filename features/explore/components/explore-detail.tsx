import Link from "next/link";
import { ArrowRight, MapPin, MessageSquareText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { DialogTitle } from "@/components/ui/dialog";
import { ImageFrame } from "@/components/ui/image-frame";
import { ViewTracker } from "@/features/analytics/components/view-tracker";
import { ReportButton } from "@/features/experiences/components/report-button";
import { fromPrice } from "@/lib/format/price";
import { mediaUrl } from "@/lib/media/url";
import type { getExploreItem, listRelatedItems } from "../queries";
import { altText, ExploreGrid } from "./explore-grid";

type Item = NonNullable<Awaited<ReturnType<typeof getExploreItem>>>;
type Related = Awaited<ReturnType<typeof listRelatedItems>>;

const KIND_LABEL: Record<string, string> = {
  portfolio: "Creator portfolio",
  experience: "Customer experience",
};

/**
 * An Explore image with who made it, the services it shows and related images.
 * Used by the full page and by the modal over the feed (`inModal`).
 */
export function ExploreDetail({
  item,
  related,
  inModal = false,
}: {
  item: Item;
  related: Related;
  inModal?: boolean;
}) {
  const title = item.caption ?? `Work by ${item.creator_name}`;
  const avatar = mediaUrl(item.creator_avatar_path);
  const fromCreator = related.filter((r) => r.same_creator);
  const similar = related.filter((r) => !r.same_creator);

  return (
    <article className="flex flex-col gap-8">
      {item.kind === "portfolio" ? <ViewTracker slug={item.creator_slug} event="portfolio_view" /> : null}
      <div className="grid gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start">
        <div className="mx-auto w-full" style={{ maxWidth: `calc(70dvh * ${item.width / item.height})` }}>
          <ImageFrame
            src={mediaUrl(item.image_path)!}
            alt={altText(item)}
            width={item.width}
            height={item.height}
            sizes="(min-width: 768px) 60vw, 100vw"
            priority
          />
        </div>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Badge tone={item.kind === "experience" ? "accent" : "brand"} className="self-start">
              {KIND_LABEL[item.kind] ?? "Explore"}
            </Badge>
            {inModal ? (
              <DialogTitle className="pr-10 text-2xl">{title}</DialogTitle>
            ) : (
              <h1 className="text-2xl">{title}</h1>
            )}
          </div>

          {item.kind === "experience" && item.experience_id ? (
            <Link
              href={`/experiences/${item.experience_id}`}
              className="flex items-center gap-3 rounded-lg border border-line p-3 hover:bg-surface-muted"
            >
              <MessageSquareText className="size-5 shrink-0 text-brand-500" aria-hidden />
              <span className="flex flex-1 flex-col">
                <span className="font-semibold">Read the experience</span>
                <span className="text-sm text-ink-500">Shared by {item.author_name}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-ink-500" aria-hidden />
            </Link>
          ) : null}

          <Link
            href={`/creator/${item.creator_slug}`}
            className="-m-2 flex items-center gap-3 rounded-lg p-2 hover:bg-surface-muted"
          >
            <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-50 text-lg font-bold text-brand-500">
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element -- pre-resized image (see ImageFrame)
                <img src={avatar} alt="" className="size-full object-cover" />
              ) : (
                item.creator_name.charAt(0).toUpperCase()
              )}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-bold">{item.creator_name}</span>
              <span className="flex flex-wrap items-center gap-x-2 text-sm text-ink-500">
                {item.category_name ? <span>{item.category_name}</span> : null}
                {item.city_name ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden /> {item.city_name}
                  </span>
                ) : null}
              </span>
            </span>
          </Link>

          {item.services.length ? (
            <div className="flex flex-col gap-2">
              <h2 className="text-sm font-bold text-ink-500">
                {item.kind === "experience" ? "Service" : "Shown in"}
              </h2>
              <ul className="flex flex-col gap-2">
                {item.services.map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/creator/${item.creator_slug}/services/${s.slug}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-line p-3 hover:bg-surface-muted"
                    >
                      <span className="flex flex-col">
                        <span className="font-semibold">{s.name}</span>
                        <span className="text-sm text-ink-500">{fromPrice(s.starting_price_inr)}</span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-ink-500" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/creator/${item.creator_slug}`} className={buttonVariants()}>
              View profile
            </Link>
            <ReportButton
              targetType={item.kind === "experience" ? "experience_photo" : "portfolio_item"}
              targetId={item.id}
            />
          </div>
        </div>
      </div>

      {fromCreator.length ? (
        <section aria-labelledby="more-from-heading" className="flex flex-col gap-3">
          <h2 id="more-from-heading" className="text-lg font-bold">
            More from {item.creator_name}
          </h2>
          <ExploreGrid items={fromCreator} label={`More from ${item.creator_name}`} />
        </section>
      ) : null}

      {similar.length ? (
        <section aria-labelledby="similar-heading" className="flex flex-col gap-3">
          <h2 id="similar-heading" className="text-lg font-bold">
            More like this
          </h2>
          <ExploreGrid items={similar} label="More like this" />
        </section>
      ) : null}
    </article>
  );
}
