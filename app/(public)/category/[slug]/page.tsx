import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { CategoryIcon } from "@/features/discovery/components/category-icon";
import { SearchResults } from "@/features/discovery/components/search-results";
import { parseSearchParams, searchHref } from "@/features/discovery/params";
import {
  listCategoryLinks,
  listCityLinks,
  listSpecialties,
  searchCreators,
} from "@/features/discovery/queries";
import { absoluteUrl } from "@/lib/config/site-url";
import { cn } from "@/lib/utils/cn";

async function getCategory(slug: string) {
  const categories = await listCategoryLinks();
  return categories.find((c) => c.slug === slug) ?? null;
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/category/[slug]">): Promise<Metadata> {
  const [{ slug }, raw] = await Promise.all([params, searchParams]);
  const category = await getCategory(slug);
  if (!category) return { title: "Category not found" };
  const filters = parseSearchParams(raw);
  const cities = await listCityLinks();
  const city = cities.find((c) => c.slug === filters.city)?.name;
  const title = city ? `${category.name} in ${city}` : category.name;
  const path = searchHref(`/category/${category.slug}`, { city: city ? filters.city : undefined });
  const filtered = Boolean(filters.q || filters.max || filters.specialty || filters.sort || filters.page > 1);
  return {
    title,
    description: `Compare ${category.name.toLowerCase()}${city ? ` in ${city}` : ""} on HireForIt: real work, services and starting prices. Contact them directly.`,
    alternates: { canonical: absoluteUrl(path) },
    robots: filtered ? { index: false, follow: true } : undefined,
    openGraph: { title, url: absoluteUrl(path) },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/category/[slug]">) {
  const [{ slug }, raw] = await Promise.all([params, searchParams]);
  const category = await getCategory(slug);
  if (!category) notFound();
  const filters = { ...parseSearchParams(raw), category: category.slug };
  const [result, categories, cities, specialties] = await Promise.all([
    searchCreators(filters),
    listCategoryLinks(),
    listCityLinks(),
    listSpecialties(),
  ]);
  const city = cities.find((c) => c.slug === filters.city)?.name;
  const basePath = `/category/${category.slug}`;

  return (
    <Container>
      <PageHeader
        title={city ? `${category.name} in ${city}` : category.name}
        description="Real work and starting prices. Contact creators directly; HireForIt never takes payment."
      />
      <nav aria-label="Other categories" className="-mx-4 mb-6 overflow-x-auto px-4">
        <ul className="flex gap-2">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={searchHref(`/category/${c.slug}`, { city: filters.city })}
                aria-current={c.slug === category.slug ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap",
                  c.slug === category.slug
                    ? "bg-ink-900 text-white"
                    : "bg-surface-muted text-ink-800 hover:bg-line",
                )}
              >
                <CategoryIcon icon={c.icon} className="size-4" /> {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <SearchResults
        basePath={basePath}
        filters={filters}
        result={result}
        categories={categories}
        cities={cities}
        specialties={specialties}
        fixedCategory
      />
    </Container>
  );
}
