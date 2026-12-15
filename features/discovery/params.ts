import { z } from "@/lib/config/zod";

/** Search filters from the URL. Bad values are dropped, never errors: links get shared and edited. */

export const SORTS = {
  relevance: "Best match",
  popular: "Popular",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
  newest: "Newest",
} as const;
export type Sort = keyof typeof SORTS;

/** Budget choices shown in the filter, in rupees (max starting price). */
export const BUDGETS = [5000, 10000, 25000, 50000, 100000] as const;

export const PAGE_SIZE = 12;

const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(60);
const optional = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

const searchParamsSchema = z.object({
  q: optional(
    z
      .string()
      .trim()
      .max(100)
      .transform((v) => v || undefined),
  ),
  category: optional(slug),
  city: optional(slug),
  max: optional(z.coerce.number().int().min(0).max(10_000_000)),
  specialty: optional(z.string().trim().min(1).max(40)),
  sort: optional(z.enum(Object.keys(SORTS) as [Sort, ...Sort[]])),
  page: z.coerce.number().int().min(1).max(100).catch(1),
});

export type SearchFilters = z.infer<typeof searchParamsSchema>;

type RawParams = Record<string, string | string[] | undefined>;

export function parseSearchParams(raw: RawParams): SearchFilters {
  // Empty form fields arrive as "" (a GET form sends every field); treat them as unset.
  const first = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, (Array.isArray(v) ? v[0] : v) || undefined]),
  );
  return searchParamsSchema.parse(first);
}

/** The URL for a filter set; empty values and page 1 are left out. */
export function searchHref(base: string, filters: Partial<SearchFilters>): string {
  const params = new URLSearchParams();
  for (const key of ["q", "category", "city", "max", "specialty", "sort", "page"] as const) {
    const value = filters[key];
    if (value === undefined || value === null || value === "") continue;
    if (key === "page" && value === 1) continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}
