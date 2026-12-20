import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/ui/states";
import { formatInr } from "@/lib/format/price";
import { BUDGETS, SORTS, searchHref, type SearchFilters } from "../params";
import type { CategoryData, SearchResult } from "../queries";
import { CreatorGrid } from "./creator-card";

type Props = {
  /** "/search" or "/category/<slug>". */
  basePath: string;
  filters: SearchFilters;
  result: SearchResult;
  categories: CategoryData[];
  cities: { name: string; slug: string }[];
  specialties: string[];
  /** On a category page the category is fixed by the URL. */
  fixedCategory?: boolean;
};

/**
 * Filters (a plain GET form, so it works before JavaScript loads and every result
 * page has a shareable URL), the result grid and page links.
 */
export function SearchResults({
  basePath,
  filters,
  result,
  categories,
  cities,
  specialties,
  fixedCategory,
}: Props) {
  const activeCount = [
    filters.city,
    filters.max,
    filters.specialty,
    fixedCategory ? null : filters.category,
  ].filter(Boolean).length;
  const linkFilters = fixedCategory ? { ...filters, category: undefined } : filters;
  const sort = filters.sort ?? (filters.q ? "relevance" : "popular");
  // Each active filter as a chip that removes just that filter.
  const chips = [
    !fixedCategory && filters.category
      ? {
          key: "category",
          label: categories.find((c) => c.slug === filters.category)?.name ?? filters.category,
        }
      : null,
    filters.city
      ? { key: "city", label: cities.find((c) => c.slug === filters.city)?.name ?? filters.city }
      : null,
    filters.max ? { key: "max", label: `Up to ${formatInr(filters.max)}` } : null,
    filters.specialty ? { key: "specialty", label: filters.specialty } : null,
  ].filter((c): c is { key: "category" | "city" | "max" | "specialty"; label: string } => c !== null);

  return (
    <div className="flex flex-col gap-6 pb-10">
      <form action={basePath} method="get" role="search" className="flex flex-col gap-3">
        <div className="flex gap-2">
          <label htmlFor="search-q" className="sr-only">
            Search creators
          </label>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-500"
              aria-hidden
            />
            <Input
              id="search-q"
              name="q"
              type="search"
              defaultValue={filters.q}
              placeholder="Name, service or city"
              className="rounded-full pl-11"
            />
          </div>
          <Button type="submit" size="lg">
            Search
          </Button>
        </div>
        {chips.length ? (
          <ul className="flex flex-wrap gap-2" aria-label="Filters on">
            {chips.map((c) => (
              <li key={c.key}>
                <Link
                  href={searchHref(basePath, { ...linkFilters, [c.key]: undefined, page: 1 })}
                  className="pressable inline-flex h-9 items-center gap-1.5 rounded-full bg-ink-900 pr-3 pl-4 text-sm font-semibold text-white"
                  aria-label={`Remove filter: ${c.label}`}
                >
                  {c.label} <X className="size-4" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <details className="group rounded-lg border border-line bg-surface">
          <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 font-semibold select-none">
            <SlidersHorizontal className="size-4" aria-hidden /> Filters
            {activeCount ? <span className="text-sm text-ink-500">({activeCount} on)</span> : null}
            <ChevronRight
              className="ml-auto size-4 text-ink-500 transition-transform duration-200 ease-out group-open:rotate-90"
              aria-hidden
            />
          </summary>
          <div className="grid gap-4 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-5">
            {fixedCategory ? null : (
              <div className="flex flex-col gap-2">
                <Label htmlFor="f-category">Category</Label>
                <Select id="f-category" name="category" defaultValue={filters.category ?? ""}>
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="f-city">City</Label>
              <Select id="f-city" name="city" defaultValue={filters.city ?? ""}>
                <option value="">All cities</option>
                {cities.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="f-max">Budget</Label>
              <Select id="f-max" name="max" defaultValue={filters.max?.toString() ?? ""}>
                <option value="">Any price</option>
                {BUDGETS.map((b) => (
                  <option key={b} value={b}>
                    Starting up to {formatInr(b)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="f-specialty">Specialty</Label>
              <Select id="f-specialty" name="specialty" defaultValue={filters.specialty ?? ""}>
                <option value="">Any specialty</option>
                {filters.specialty && !specialties.includes(filters.specialty) ? (
                  <option value={filters.specialty}>{filters.specialty}</option>
                ) : null}
                {specialties.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="f-sort">Sort by</Label>
              <Select id="f-sort" name="sort" defaultValue={sort}>
                {Object.entries(SORTS)
                  .filter(([key]) => key !== "relevance" || filters.q)
                  .map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
              </Select>
            </div>
            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-5">
              <Button type="submit">Apply filters</Button>
              {activeCount ? (
                <Button asChild variant="ghost">
                  <Link href={searchHref(basePath, { q: filters.q })}>Clear filters</Link>
                </Button>
              ) : null}
            </div>
          </div>
        </details>
      </form>

      <p className="text-sm text-ink-500" role="status">
        {result.total === 0
          ? "No creators found"
          : `${result.total} ${result.total === 1 ? "creator" : "creators"}${filters.q ? ` for “${filters.q}”` : ""}`}
        {result.relaxed ? ". No creator matched every word, so these match some of them." : ""}
      </p>

      <h2 className="sr-only">Results</h2>
      {result.items.length ? (
        <CreatorGrid creators={result.items} label="Search results" layout="list" />
      ) : (
        <EmptyState
          icon={<Search />}
          title="No creators match yet"
          description="Try fewer words, another city or a higher budget."
          action={
            <Button asChild variant="secondary">
              <Link href={basePath}>Clear search</Link>
            </Button>
          }
        />
      )}

      {result.pageCount > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-center gap-3">
          {result.page > 1 ? (
            <Button asChild variant="secondary">
              <Link href={searchHref(basePath, { ...linkFilters, page: result.page - 1 })} rel="prev">
                <ChevronLeft /> Previous
              </Link>
            </Button>
          ) : null}
          <span className="text-sm text-ink-500">
            Page {result.page} of {result.pageCount}
          </span>
          {result.page < result.pageCount ? (
            <Button asChild variant="secondary">
              <Link href={searchHref(basePath, { ...linkFilters, page: result.page + 1 })} rel="next">
                Next <ChevronRight />
              </Link>
            </Button>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
