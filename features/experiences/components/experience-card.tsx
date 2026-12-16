import Link from "next/link";
import { Images } from "lucide-react";
import { ImageFrame } from "@/components/ui/image-frame";
import { mediaUrl } from "@/lib/media/url";
import { excerpt, formatPostedDate } from "../format";
import type { ExperienceCardData } from "../queries";
import { RatingStars } from "./rating-stars";

/** Card for an experience. `showCreator` names who it is about (off on the creator's own page). */
export function ExperienceCard({
  experience: e,
  showCreator = true,
}: {
  experience: ExperienceCardData;
  showCreator?: boolean;
}) {
  const cover = mediaUrl(e.cover_thumb_path);
  return (
    <Link
      href={`/experiences/${e.id}`}
      className="flex h-full gap-4 rounded-lg border border-line bg-surface p-4 transition-colors hover:bg-surface-muted"
    >
      {cover ? (
        <div className="relative w-24 shrink-0 self-start">
          <ImageFrame src={cover} alt="" ratio="1/1" />
          {e.photo_count > 1 ? (
            <span className="absolute right-1 bottom-1 inline-flex items-center gap-1 rounded-full bg-ink-900/75 px-1.5 py-0.5 text-xs font-semibold text-white">
              <Images className="size-3" aria-hidden />
              {e.photo_count}
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h3 className="font-bold">{e.title}</h3>
        {e.rating ? <RatingStars rating={e.rating} /> : null}
        <p className="text-sm text-ink-800">{excerpt(e.body)}</p>
        <p className="mt-auto text-xs text-ink-500">
          {e.author_name}
          {showCreator ? ` about ${e.creator_name}` : ""}
          {e.service_name ? ` · ${e.service_name}` : ""} · {formatPostedDate(e.created_at)}
        </p>
      </div>
    </Link>
  );
}
