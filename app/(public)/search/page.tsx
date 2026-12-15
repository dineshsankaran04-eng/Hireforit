import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { SearchResults } from "@/features/discovery/components/search-results";
import { parseSearchParams } from "@/features/discovery/params";
import {
  listCategoryLinks,
  listCityLinks,
  listSpecialties,
  searchCreators,
} from "@/features/discovery/queries";

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const filters = parseSearchParams(await searchParams);
  return {
    title: filters.q ? `“${filters.q}”: creators` : "Search creators",
    // Search result pages are thin and endless; category pages are the ones to index.
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const filters = parseSearchParams(await searchParams);
  const [result, categories, cities, specialties] = await Promise.all([
    searchCreators(filters),
    listCategoryLinks(),
    listCityLinks(),
    listSpecialties(),
  ]);
  return (
    <Container>
      <PageHeader title="Search" description="Find creators by name, category, service or city." />
      <SearchResults
        basePath="/search"
        filters={filters}
        result={result}
        categories={categories}
        cities={cities}
        specialties={specialties}
      />
    </Container>
  );
}
