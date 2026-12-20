import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Clock, MapPin, MessageSquarePlus, Star } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { ImageFrame } from "@/components/ui/image-frame";
import { Price } from "@/components/ui/price";
import { ContactButtons } from "@/features/creators/components/contact-buttons";
import { ViewTracker } from "@/features/analytics/components/view-tracker";
import { PublicPageLink, UnclaimedNotice } from "@/features/creators/components/unclaimed-notice";
import { StickyContactBar } from "@/features/creators/components/sticky-contact-bar";
import { PortfolioGallery } from "@/features/creators/components/portfolio-gallery";
import { SaveCreatorButton } from "@/features/creators/components/save-creator-button";
import { getCreatorPage, isCreatorSaved } from "@/features/creators/queries";
import { ExperienceCard } from "@/features/experiences/components/experience-card";
import { ReportButton } from "@/features/experiences/components/report-button";
import { getExperienceSummary, listExperiences } from "@/features/experiences/queries";
import { getCurrentAccount } from "@/lib/auth/session";
import { absoluteUrl } from "@/lib/config/site-url";
import { formatDuration } from "@/lib/format/duration";
import { formatInr, fromPrice } from "@/lib/format/price";
import { mediaUrl } from "@/lib/media/url";

export async function generateMetadata({ params }: PageProps<"/creator/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const creator = await getCreatorPage(slug);
  if (!creator) return { title: "Creator not found" };
  const category = creator.categories[0]?.name;
  const title = [creator.display_name, category, creator.city?.name].filter(Boolean).join(" · ");
  const description =
    creator.bio?.slice(0, 160) ?? `${creator.display_name} on HireForIt. See portfolio, services and prices.`;
  const image = mediaUrl(creator.portfolio[0]?.image_path ?? creator.avatar_path);
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(`/creator/${creator.slug}`) },
    // Unclaimed listings stay out of search engines until the creator claims them.
    robots: creator.status === "published" && !creator.is_unclaimed ? undefined : { index: false },
    openGraph: {
      title,
      description,
      type: "profile",
      url: absoluteUrl(`/creator/${creator.slug}`),
      images: image ? [{ url: image.startsWith("/") ? absoluteUrl(image) : image }] : undefined,
    },
  };
}

export default async function CreatorPage({ params }: PageProps<"/creator/[slug]">) {
  const { slug } = await params;
  const creator = await getCreatorPage(slug);
  if (!creator) notFound();
  const account = await getCurrentAccount();
  const isOwner = account?.id === creator.owner_id;
  const [saved, experiences, summary] = await Promise.all([
    account && !isOwner ? isCreatorSaved(account.id, creator.id) : false,
    listExperiences({ creatorId: creator.id, limit: 6 }),
    getExperienceSummary(creator.id),
  ]);
  const isPublic = creator.status === "published";
  const unclaimed = isPublic && creator.is_unclaimed;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: creator.display_name,
      url: absoluteUrl(`/creator/${creator.slug}`),
      description: creator.bio ?? undefined,
      jobTitle: creator.categories[0]?.name,
      address: creator.city
        ? { "@type": "PostalAddress", addressLocality: creator.city.name, addressCountry: "IN" }
        : undefined,
      makesOffer: creator.services.map((s) => ({
        "@type": "Offer",
        name: s.name,
        url: absoluteUrl(`/creator/${creator.slug}/services/${s.slug}`),
        priceSpecification: {
          "@type": "PriceSpecification",
          minPrice: s.starting_price_inr,
          priceCurrency: "INR",
        },
      })),
    },
  };
  const avatar = mediaUrl(creator.avatar_path);

  return (
    <Container className="flex flex-col gap-10 pt-6 pb-24 lg:py-10">
      {isPublic && !unclaimed ? (
        <script
          type="application/ld+json"
          // JSON.stringify output with "<" escaped cannot close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      ) : null}
      {isPublic && !isOwner ? <ViewTracker slug={creator.slug} event="profile_view" /> : null}
      {creator.status !== "published" ? (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-lg bg-accent-50 p-4 text-sm">
          <strong>Preview.</strong> Only you can see this page until you publish it.
          <Button asChild size="sm" variant="secondary" className="ml-auto">
            <Link href="/studio">Back to studio</Link>
          </Button>
        </div>
      ) : null}

      <header className="flex flex-col gap-6 md:flex-row md:items-start">
        <div className="grid size-28 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-50 text-4xl font-bold text-brand-500">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element -- pre-resized image (see ImageFrame)
            <img src={avatar} alt={creator.display_name} className="size-full object-cover" />
          ) : (
            creator.display_name.charAt(0).toUpperCase()
          )}
        </div>
        <div className="flex flex-1 flex-col gap-3">
          <h1 className="text-3xl">{creator.display_name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-500">
            {creator.city ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" aria-hidden /> {creator.city.name}
              </span>
            ) : null}
            {creator.categories.map((c) => (
              <Badge key={c!.slug} tone="brand">
                {c!.name}
              </Badge>
            ))}
          </div>
          {creator.starting_price_inr !== null ? <Price amount={creator.starting_price_inr} /> : null}
          {summary.count ? (
            <a
              href="#experiences"
              className="inline-flex items-center gap-1.5 self-start text-sm hover:underline"
            >
              <Star className="size-4 fill-accent-500 text-accent-500" aria-hidden />
              {summary.average != null ? <strong>{summary.average.toFixed(1)}</strong> : null}
              <span className="text-ink-500">
                {summary.average != null ? "· " : ""}
                {summary.count} {summary.count === 1 ? "experience" : "experiences"}
              </span>
            </a>
          ) : null}
          {creator.bio ? <p className="max-w-2xl whitespace-pre-line text-ink-800">{creator.bio}</p> : null}
          {creator.specialties.length ? (
            <ul className="flex flex-wrap gap-2" aria-label="Specialties">
              {creator.specialties.map((s) => (
                <li key={s} className="rounded-full bg-surface-muted px-3 py-1 text-sm">
                  {s}
                </li>
              ))}
            </ul>
          ) : null}
          {isOwner ? (
            <Button asChild variant="secondary" className="self-start">
              <Link href="/studio/profile">Edit profile</Link>
            </Button>
          ) : unclaimed && creator.public_url ? (
            <div className="flex flex-wrap gap-2">
              <PublicPageLink url={creator.public_url} source={creator.source_name} />
              <SaveCreatorButton creatorId={creator.id} initialSaved={saved} />
            </div>
          ) : creator.status === "published" ? (
            <div id="creator-actions" className="flex flex-wrap gap-2">
              <ContactButtons
                creatorId={creator.id}
                hasPhone={creator.hasPhone}
                hasWhatsapp={creator.hasWhatsapp}
              />
              <SaveCreatorButton creatorId={creator.id} initialSaved={saved} />
            </div>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-3 text-xs text-ink-500">
            <p>No payment is collected on HireForIt. Contacting a creator does not confirm a booking.</p>
            {!isOwner && isPublic ? <ReportButton targetType="creator" targetId={creator.id} /> : null}
          </div>
        </div>
      </header>

      {unclaimed ? (
        <UnclaimedNotice
          name={creator.display_name}
          slug={creator.slug}
          source={creator.source_name}
          checked={creator.source_checked_on}
        />
      ) : (
        <>
          <section aria-labelledby="portfolio-heading" className="flex flex-col gap-4">
            <h2 id="portfolio-heading" className="text-2xl">
              Portfolio
            </h2>
            {creator.portfolio.length ? (
              <PortfolioGallery
                photos={creator.portfolio.map((p, i) => ({
                  id: p.id,
                  thumb: mediaUrl(p.thumb_path)!,
                  full: mediaUrl(p.image_path)!,
                  width: p.width,
                  height: p.height,
                  alt: p.caption ?? `${creator.display_name}, portfolio photo ${i + 1}`,
                  caption: p.caption,
                }))}
              />
            ) : (
              <p className="text-ink-500">No photos yet.</p>
            )}
          </section>

          <section aria-labelledby="services-heading" className="flex flex-col gap-4">
            <h2 id="services-heading" className="text-2xl">
              Services
            </h2>
            {creator.services.length ? (
              <div className="flex flex-col gap-6">
                {creator.services.map((s) => (
                  <Card key={s.id} id={`service-${s.slug}`}>
                    <CardBody className="gap-5">
                      <div className="flex flex-col gap-4 md:flex-row">
                        {s.cover_path ? (
                          <ImageFrame
                            src={mediaUrl(s.cover_path)!}
                            alt=""
                            ratio="4/3"
                            className="md:w-64 md:shrink-0"
                          />
                        ) : null}
                        <div className="flex flex-col gap-2">
                          <h3 className="text-xl">
                            <Link
                              href={`/creator/${creator.slug}/services/${s.slug}`}
                              className="hover:text-brand-600"
                            >
                              {s.name}
                            </Link>
                          </h3>
                          <Price amount={s.starting_price_inr} />
                          {s.duration_minutes ? (
                            <span className="inline-flex items-center gap-1 text-sm text-ink-500">
                              <Clock className="size-4" aria-hidden /> About{" "}
                              {formatDuration(s.duration_minutes)}
                            </span>
                          ) : null}
                          {s.description ? (
                            <p className="whitespace-pre-line text-ink-800">{s.description}</p>
                          ) : null}
                        </div>
                      </div>
                      {s.packages.length ? (
                        <ul
                          className="grid gap-3 md:grid-cols-2 xl:grid-cols-3"
                          aria-label={`${s.name} packages`}
                        >
                          {s.packages.map((p) => (
                            <li key={p.id} className="flex flex-col gap-3 rounded-lg border border-line p-4">
                              <div className="flex items-baseline justify-between gap-2">
                                <h4 className="font-bold">{p.name}</h4>
                                <span className="font-semibold">{fromPrice(p.price_inr)}</span>
                              </div>
                              {p.inclusions.length ? (
                                <ul className="list-disc pl-5 text-sm text-ink-800">
                                  {p.inclusions.map((inc) => (
                                    <li key={inc}>{inc}</li>
                                  ))}
                                </ul>
                              ) : null}
                              {p.package_options.length ? (
                                <ul className="flex flex-col gap-1 text-sm text-ink-500" aria-label="Options">
                                  {p.package_options.map((o) => (
                                    <li key={o.id} className="flex justify-between gap-2">
                                      <span>
                                        {o.label}
                                        {o.kind === "duration" && o.is_default ? " (default)" : ""}
                                      </span>
                                      <span>
                                        {o.price_delta_inr ? `+${formatInr(o.price_delta_inr)}` : "Included"}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              ) : null}
                              <Button asChild variant="secondary" size="sm" className="mt-auto self-start">
                                <Link
                                  href={`/creator/${creator.slug}/services/${s.slug}?package=${p.id}#planner`}
                                >
                                  Plan this package
                                </Link>
                              </Button>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <Button asChild variant="link" className="self-start">
                        <Link href={`/creator/${creator.slug}/services/${s.slug}`}>View service details</Link>
                      </Button>
                    </CardBody>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-ink-500">No services listed yet.</p>
            )}
          </section>

          {isPublic ? (
            <section
              id="experiences"
              aria-labelledby="experiences-heading"
              className="flex scroll-mt-24 flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="experiences-heading" className="text-2xl">
                  Experiences
                </h2>
                {!isOwner ? (
                  <Button asChild variant="secondary">
                    <Link href={`/experiences/new?creator=${creator.slug}`}>
                      <MessageSquarePlus aria-hidden /> Share your experience
                    </Link>
                  </Button>
                ) : null}
              </div>
              {experiences.length ? (
                <>
                  <p className="text-sm text-ink-500">
                    Shared by customers. HireForIt doesn&apos;t check them.
                  </p>
                  <ul className="grid gap-3 md:grid-cols-2">
                    {experiences.map((e) => (
                      <li key={e.id}>
                        <ExperienceCard experience={e} showCreator={false} />
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-ink-500">
                  No experiences yet.{" "}
                  {isOwner
                    ? "Customers can share one from this page."
                    : "Worked with them? Be the first to share."}
                </p>
              )}
            </section>
          ) : null}
        </>
      )}
      {!isOwner && isPublic && (creator.hasWhatsapp || creator.hasPhone) ? (
        <StickyContactBar
          watchId="creator-actions"
          name={creator.display_name}
          price={creator.starting_price_inr !== null ? fromPrice(creator.starting_price_inr) : undefined}
        >
          <ContactButtons
            creatorId={creator.id}
            hasPhone={creator.hasPhone}
            hasWhatsapp={creator.hasWhatsapp}
          />
        </StickyContactBar>
      ) : null}
    </Container>
  );
}
