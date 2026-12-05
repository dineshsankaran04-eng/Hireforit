import Link from "next/link";
import { Search } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export default function HomePage() {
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
                placeholder="What are you looking for?"
                className="h-12 w-full rounded-full bg-surface pr-4 pl-11 text-ink-900 placeholder:text-ink-500"
              />
            </div>
            <Button type="submit" variant="cta" size="lg">
              Search
            </Button>
          </form>
        </Container>
      </section>
      <Container>
        <EmptyState
          title="Creators are on their way"
          description="Categories, recommended creators and popular work will appear here once creators start publishing."
          action={
            <Button asChild variant="secondary">
              <Link href="/explore">Go to Explore</Link>
            </Button>
          }
        />
      </Container>
    </>
  );
}
