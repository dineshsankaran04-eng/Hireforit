import type { Metadata } from "next";
import Link from "next/link";
import { Compass } from "lucide-react";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { listCategoryLinks } from "@/features/discovery/queries";
import { ExploreFeed } from "@/features/explore/components/explore-feed";
import { parseCategory, parseCursor } from "@/features/explore/cursor";
import { listExplorePage } from "@/features/explore/queries";
import { absoluteUrl } from "@/lib/config/site-url";
import { cn } from "@/lib/utils/cn";

export async function generateMetadata({ searchParams }: PageProps<"/explore">): Promise<Metadata> {
  const params = await searchParams;
  const category = parseCategory(params.category);
  const name = category ? (await listCategoryLinks()).find((c) => c.slug === category)?.name : undefined;
  return {
    title: name ? `Explore ${name.toLowerCase()}` : "Explore",
    description:
      "Browse real work from photographers, makeup artists, mehndi artists and more, and find who made it.",
    alternates: { canonical: absoluteUrl(category ? `/explore?category=${category}` : "/explore") },
    // Later pages of the no-script fallback aren't worth indexing.
    robots: params.cursor ? { index: false } : undefined,
  };
}

function pill(selected: boolean) {
  return cn(
    "inline-flex h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors",
    selected ? "bg-ink-900 text-white" : "bg-surface-muted text-ink-800 hover:bg-line",
  );
}

export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const params = await searchParams;
  const category = parseCategory(params.category);
  const cursor = parseCursor(params.cursor);
  const [categories, page] = await Promise.all([listCategoryLinks(), listExplorePage({ category, cursor })]);

  return (
    <Container className="pb-12">
      <PageHeader
        title="Explore"
        description="Real work from creators and photos from their customers. Tap an image to see who made it."
      />

      <nav aria-label="Categories" className="-mx-4 mb-6 overflow-x-auto px-4">
        <ul className="flex gap-2 pb-1">
          <li>
            <Link href="/explore" className={pill(!category)} aria-current={!category ? "page" : undefined}>
              All
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/explore?category=${c.slug}`}
                className={pill(category === c.slug)}
                aria-current={category === c.slug ? "page" : undefined}
              >
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {cursor ? (
        <p className="mb-4 text-sm">
          <Link
            href={category ? `/explore?category=${category}` : "/explore"}
            className="font-semibold underline"
          >
            Back to the newest
          </Link>
        </p>
      ) : null}

      {page.items.length ? (
        <ExploreFeed
          key={`${category ?? ""}|${params.cursor ?? ""}`}
          initialItems={page.items}
          initialCursor={page.nextCursor}
          category={category}
        />
      ) : (
        <EmptyState
          icon={<Compass />}
          title={category ? "Nothing here yet" : "Nothing to explore yet"}
          description={
            category
              ? "No creators in this category have shared work yet. Try another category."
              : "Work from creators and their customers will appear here as it is shared."
          }
          action={
            category ? (
              <Link href="/explore" className={buttonVariants({ variant: "secondary" })}>
                See all work
              </Link>
            ) : undefined
          }
        />
      )}
    </Container>
  );
}
