import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { ImageFrame } from "@/components/ui/image-frame";
import { Price } from "@/components/ui/price";
import { EmptyState } from "@/components/ui/states";
import { CategoryIcon } from "@/features/discovery/components/category-icon";
import { CreatorGrid } from "@/features/discovery/components/creator-card";
import {
  listCategoryLinks,
  listCityLinks,
  listCreators,
  listFeaturedServices,
  listInterestSlugs,
  listPopularWork,
} from "@/features/discovery/queries";
import { getCurrentAccount } from "@/lib/auth/session";
import { mediaUrl } from "@/lib/media/url";

function Section({
  id,
  title,
  href,
  children,
}: {
  id: string;
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <h2 id={id} className="text-xl lg:text-2xl">
          {title}
        </h2>
        {href ? (
          <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600">
            See all <ArrowRight className="size-4" aria-hidden />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export default async function HomePage() {
  const account = await getCurrentAccount();
  const [categories, cities, popular, work, services, interests] = await Promise.all([
    listCategoryLinks(),
    listCityLinks(),
    listCreators({ sort: "popular", limit: 8 }),
    listPopularWork(12),
    listFeaturedServices(8),
    account ? listInterestSlugs(account.id) : Promise.resolve([]),
  ]);
  const city = cities.find((c) => c.id === account?.cityId) ?? null;
  const [recommended, nearYou] = await Promise.all([
    interests.length
      ? listCreators({ categories: interests, city: city?.slug, sort: "popular", limit: 4 }).then((r) =>
          r.length ? r : listCreators({ categories: interests, sort: "popular", limit: 4 }),
        )
      : Promise.resolve([]),
    city ? listCreators({ city: city.slug, sort: "popular", limit: 4 }) : Promise.resolve([]),
  ]);

  return (
    <>
      <section className="bg-brand-500 text-white">
        <Container className="flex flex-col gap-6 py-10 lg:py-20">
          <h1 className="max-w-2xl text-3xl leading-tight text-white lg:text-4xl">
            Find trusted creators near you
            <span className="mt-1 block text-lg font-semibold lg:text-xl">
              <span className="opacity-80">— just </span>
              <span className="text-accent-400">Hireforit.</span>
            </span>
          </h1>
          <p className="max-w-xl text-white/85">
            See real work and starting prices from photographers, makeup artists, mehndi artists and more,
            then contact them directly.
          </p>
          <form action="/search" role="search" className="flex max-w-xl gap-2">
            <label htmlFor="home-search" className="sr-only">
              Search creators
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-500"
                aria-hidden
              />
              <input
                id="home-search"
                name="q"
                type="search"
                placeholder="Try “bridal makeup Chennai”"
                className="h-12 w-full rounded-full bg-surface pr-4 pl-11 text-ink-900 placeholder:text-ink-500"
              />
            </div>
            <Button type="submit" variant="cta" size="lg">
              Search
            </Button>
          </form>
        </Container>
      </section>

      <Container className="flex flex-col gap-12 py-8 lg:py-12">
        <section aria-labelledby="categories-heading" className="flex flex-col gap-4">
          <h2 id="categories-heading" className="text-xl lg:text-2xl">
            Categories
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/category/${c.slug}`}
                  className="flex h-full items-center gap-3 rounded-lg border border-line bg-surface p-3 font-semibold hover:border-brand-200 hover:bg-brand-50"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-500">
                    <CategoryIcon icon={c.icon} className="size-5" />
                  </span>
                  <span className="text-sm leading-tight">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {popular.length === 0 ? (
          <EmptyState
            title="Creators are on their way"
            description="Recommended creators and popular work will appear here once creators start publishing."
            action={
              <Button asChild variant="secondary">
                <Link href="/onboarding/creator">Become a creator</Link>
              </Button>
            }
          />
        ) : null}

        {recommended.length ? (
          <Section id="recommended-heading" title="Recommended for you" href={`/category/${interests[0]}`}>
            <CreatorGrid creators={recommended} label="Recommended for you" />
          </Section>
        ) : null}

        {city && nearYou.length ? (
          <Section
            id="near-heading"
            title={`Near you in ${city.name}`}
            href={`/search?city=${city.slug}&sort=popular`}
          >
            <CreatorGrid creators={nearYou} label={`Creators in ${city.name}`} />
          </Section>
        ) : null}

        {popular.length ? (
          <Section id="popular-heading" title="Popular creators" href="/search?sort=popular">
            <CreatorGrid creators={popular} label="Popular creators" />
          </Section>
        ) : null}

        {services.length ? (
          <Section id="services-heading" title="Featured services">
            <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2" aria-label="Featured services">
              {services.map((s) => (
                <li key={s.id} className="w-64 shrink-0 snap-start">
                  <Link
                    href={`/creator/${s.creator_slug}/services/${s.slug}`}
                    className="flex flex-col gap-2 rounded-lg hover:opacity-90"
                  >
                    <ImageFrame src={mediaUrl(s.cover_path)!} alt="" ratio="4/3" />
                    <span className="font-bold">{s.name}</span>
                    <span className="text-sm text-ink-500">
                      {s.creator_name}
                      {s.city_name ? ` · ${s.city_name}` : ""}
                    </span>
                    <Price amount={s.starting_price_inr} format="short" className="text-sm" />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        {work.length ? (
          <Section id="work-heading" title="Popular work" href="/explore">
            <ul className="columns-2 gap-3 md:columns-3 xl:columns-4 [&>li]:mb-3" aria-label="Popular work">
              {work.map((w) => (
                <li key={w.id} className="break-inside-avoid">
                  <Link href={`/creator/${w.creator_slug}`} className="flex flex-col gap-1">
                    <ImageFrame
                      src={mediaUrl(w.thumb_path)!}
                      alt={w.caption ?? `Work by ${w.creator_name}`}
                      width={w.width}
                      height={w.height}
                    />
                    <span className="text-sm text-ink-500">{w.creator_name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}
      </Container>
    </>
  );
}
