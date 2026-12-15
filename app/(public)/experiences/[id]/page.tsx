import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, EyeOff } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { ImageFrame } from "@/components/ui/image-frame";
import { ExperienceOwnerTools } from "@/features/experiences/components/experience-owner-tools";
import { RatingStars } from "@/features/experiences/components/rating-stars";
import { ReportButton } from "@/features/experiences/components/report-button";
import { excerpt, formatPostedDate } from "@/features/experiences/format";
import { getExperience } from "@/features/experiences/queries";
import { absoluteUrl } from "@/lib/config/site-url";
import { mediaUrl } from "@/lib/media/url";

export async function generateMetadata({ params }: PageProps<"/experiences/[id]">): Promise<Metadata> {
  const { id } = await params;
  const e = await getExperience(id);
  if (!e) return { title: "Experience not found" };
  const cover = e.photos[0] ? mediaUrl(e.photos[0].image_path)! : null;
  return {
    title: `${e.title} · ${e.creator_name}`,
    description: excerpt(e.body, 160),
    alternates: { canonical: absoluteUrl(`/experiences/${e.id}`) },
    robots: e.status === "published" ? undefined : { index: false },
    openGraph: {
      title: e.title,
      description: excerpt(e.body, 160),
      url: absoluteUrl(`/experiences/${e.id}`),
      images: cover ? [{ url: cover.startsWith("/") ? absoluteUrl(cover) : cover }] : undefined,
    },
  };
}

export default async function ExperiencePage({ params, searchParams }: PageProps<"/experiences/[id]">) {
  const { id } = await params;
  const { shared } = await searchParams;
  const e = await getExperience(id);
  if (!e) notFound();
  const avatar = mediaUrl(e.creator_avatar_path);

  return (
    <Container className="max-w-3xl py-8">
      <article className="flex flex-col gap-6">
        {e.is_mine && shared ? (
          <p
            role="status"
            className="flex items-center gap-2 rounded-lg bg-success/10 p-4 text-sm font-semibold text-success"
          >
            <CheckCircle2 className="size-5 shrink-0" aria-hidden /> Shared. Add photos below if you have any.
          </p>
        ) : null}
        {e.status !== "published" ? (
          <p
            role="status"
            className="flex items-start gap-2 rounded-lg bg-warning/10 p-4 text-sm text-warning"
          >
            <EyeOff className="size-5 shrink-0" aria-hidden />
            <span>
              <strong>Hidden.</strong> Several people reported this experience, so it&apos;s hidden while our
              team reviews it. Only you can see it.
            </span>
          </p>
        ) : null}

        <header className="flex flex-col gap-3">
          <Badge tone="accent" className="self-start">
            Customer experience
          </Badge>
          <h1 className="text-3xl">{e.title}</h1>
          {e.rating ? <RatingStars rating={e.rating} className="[&_svg]:size-5" /> : null}
          <p className="text-sm text-ink-500">
            Shared by {e.author_name} · {formatPostedDate(e.created_at)}
            {e.city_name ? ` · ${e.city_name}` : ""}
          </p>
        </header>

        <Link
          href={`/creator/${e.creator_slug}`}
          className="flex items-center gap-3 rounded-lg border border-line p-3 hover:bg-surface-muted"
        >
          <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-50 text-lg font-bold text-brand-500">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- pre-resized image (see ImageFrame)
              <img src={avatar} alt="" className="size-full object-cover" />
            ) : (
              e.creator_name.charAt(0).toUpperCase()
            )}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-xs text-ink-500">About</span>
            <span className="font-bold">{e.creator_name}</span>
            {e.service_name ? <span className="text-sm text-ink-500">{e.service_name}</span> : null}
          </span>
          <ArrowRight className="size-4 shrink-0 text-ink-500" aria-hidden />
        </Link>

        <p className="whitespace-pre-line">{e.body}</p>

        {e.photos.length ? (
          <ul className="grid gap-3 sm:grid-cols-2" aria-label="Photos">
            {e.photos.map((p, i) => (
              <li key={p.id} className="flex flex-col gap-1">
                <ImageFrame
                  src={mediaUrl(p.image_path)!}
                  alt={`Photo ${i + 1} from this experience`}
                  width={p.width}
                  height={p.height}
                  sizes="(min-width: 640px) 380px, 100vw"
                  priority={i < 2}
                />
                {!e.is_mine ? (
                  <div className="self-end">
                    <ReportButton targetType="experience_photo" targetId={p.id} />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        {e.is_mine ? (
          <ExperienceOwnerTools experienceId={e.id} photos={e.photos} />
        ) : (
          <div className="flex items-center justify-between gap-3 border-t border-line pt-4 text-sm text-ink-500">
            <span>Experiences are shared by customers and aren&apos;t checked by HireForIt.</span>
            <ReportButton targetType="experience" targetId={e.id} />
          </div>
        )}
      </article>
    </Container>
  );
}
