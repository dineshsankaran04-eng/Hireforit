import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Clock, MapPin } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Card, CardBody } from "@/components/ui/card";
import { ImageFrame } from "@/components/ui/image-frame";
import { Price } from "@/components/ui/price";
import { getCreatorPage, listServiceImages } from "@/features/creators/queries";
import { listCityLinks } from "@/features/discovery/queries";
import { PackagePlanner } from "@/features/plans/components/package-planner";
import { getCurrentAccount } from "@/lib/auth/session";
import { absoluteUrl } from "@/lib/config/site-url";
import { formatDuration } from "@/lib/format/duration";
import { mediaUrl } from "@/lib/media/url";

type Params = PageProps<"/creator/[slug]/services/[serviceSlug]">;

async function load(params: Params["params"]) {
  const { slug, serviceSlug } = await params;
  const creator = await getCreatorPage(slug);
  const service = creator?.services.find((s) => s.slug === serviceSlug);
  return creator && service ? { creator, service } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const found = await load(params);
  if (!found) return { title: "Service not found" };
  const { creator, service } = found;
  const title = `${service.name} by ${creator.display_name}${creator.city ? `, ${creator.city.name}` : ""}`;
  const path = `/creator/${creator.slug}/services/${service.slug}`;
  const description =
    service.description?.slice(0, 160) ??
    `${service.name} from ${creator.display_name}. Starting from ₹${service.starting_price_inr}. Plan a package and contact them directly.`;
  const image = mediaUrl(service.cover_path ?? creator.portfolio[0]?.image_path ?? null);
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(path) },
    robots: creator.status === "published" ? undefined : { index: false },
    openGraph: {
      title,
      description,
      url: absoluteUrl(path),
      images: image ? [{ url: image.startsWith("/") ? absoluteUrl(image) : image }] : undefined,
    },
  };
}

export default async function ServicePage({ params, searchParams }: Params) {
  const found = await load(params);
  if (!found) notFound();
  const { creator, service } = found;
  const [{ package: packageParam }, account, cities, images] = await Promise.all([
    searchParams,
    getCurrentAccount(),
    listCityLinks(),
    listServiceImages(service.id),
  ]);
  const path = `/creator/${creator.slug}/services/${service.slug}`;

  return (
    <Container className="flex flex-col gap-8 py-6 lg:py-10">
      <Link
        href={`/creator/${creator.slug}`}
        className="inline-flex items-center gap-1 self-start text-sm font-semibold text-brand-600"
      >
        <ChevronLeft className="size-4" aria-hidden /> {creator.display_name}
      </Link>

      <header className="flex flex-col gap-6 md:flex-row">
        {service.cover_path ? (
          <ImageFrame
            src={mediaUrl(service.cover_path)!}
            alt=""
            ratio="4/3"
            className="md:w-96 md:shrink-0"
            priority
          />
        ) : null}
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl">{service.name}</h1>
          <p className="text-ink-500">
            by{" "}
            <Link href={`/creator/${creator.slug}`} className="font-semibold text-ink-900 underline">
              {creator.display_name}
            </Link>
            {creator.city ? (
              <span className="ml-2 inline-flex items-center gap-1">
                <MapPin className="size-4" aria-hidden /> {creator.city.name}
              </span>
            ) : null}
          </p>
          <Price amount={service.starting_price_inr} />
          {service.duration_minutes ? (
            <span className="inline-flex items-center gap-1 text-sm text-ink-500">
              <Clock className="size-4" aria-hidden /> About {formatDuration(service.duration_minutes)}
            </span>
          ) : null}
          {service.description ? (
            <p className="max-w-2xl whitespace-pre-line">{service.description}</p>
          ) : null}
        </div>
      </header>

      {images.length ? (
        <section aria-labelledby="service-work-heading" className="flex flex-col gap-4">
          <h2 id="service-work-heading" className="text-2xl">
            Work from this service
          </h2>
          <ul className="columns-2 gap-3 md:columns-3 xl:columns-4 [&>li]:mb-3">
            {images.map((p, i) => (
              <li key={p.id} className="break-inside-avoid">
                <a href={mediaUrl(p.image_path)!} target="_blank" rel="noopener">
                  <ImageFrame
                    src={mediaUrl(p.thumb_path)!}
                    alt={p.caption ?? `${service.name}, photo ${i + 1}`}
                    width={p.width}
                    height={p.height}
                  />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section id="planner" aria-labelledby="planner-heading" className="scroll-mt-24">
        <Card>
          <CardBody className="gap-6 p-4 md:p-6">
            <div className="flex flex-col gap-1">
              <h2 id="planner-heading" className="text-2xl">
                Plan your package
              </h2>
              <p className="text-ink-500">
                Pick options to see an estimate, then share the plan with {creator.display_name}.
              </p>
            </div>
            {service.packages.length === 0 ? (
              <p className="text-ink-500">
                This service has no packages yet. Contact the creator from their profile for a quote.
              </p>
            ) : creator.status !== "published" ? (
              <p className="rounded-lg bg-accent-50 p-4 text-sm">
                Customers can plan your packages here once your profile is published.
              </p>
            ) : (
              <PackagePlanner
                creator={{
                  name: creator.display_name,
                  hasPhone: creator.hasPhone,
                  hasWhatsapp: creator.hasWhatsapp,
                }}
                service={{ name: service.name, url: absoluteUrl(path) }}
                packages={service.packages}
                cities={cities.map(({ id, name }) => ({ id, name }))}
                initialPackageId={typeof packageParam === "string" ? packageParam : undefined}
                defaultCityId={account?.cityId ?? null}
              />
            )}
          </CardBody>
        </Card>
      </section>
    </Container>
  );
}
