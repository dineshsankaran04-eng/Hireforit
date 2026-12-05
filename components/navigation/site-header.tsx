import Link from "next/link";
import { Search, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { TopNavLinks } from "./top-nav-links";

/**
 * Site header. Mobile: logo + search icon. Desktop (lg+): full top navigation
 * with a search field and account entry. Sign-in state arrives in Milestone 2.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-(--nav-top-height) max-w-7xl items-center gap-4 px-4 lg:px-8">
        <Logo />
        <nav aria-label="Main" className="ml-4 hidden lg:block">
          <TopNavLinks />
        </nav>
        <form action="/search" role="search" className="ml-auto hidden w-full max-w-sm lg:block">
          <label htmlFor="site-search" className="sr-only">
            Search creators
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-500"
              aria-hidden
            />
            <input
              id="site-search"
              name="q"
              type="search"
              placeholder="Search photographers, makeup artists…"
              className="h-11 w-full rounded-full bg-surface-muted pr-4 pl-11 text-sm placeholder:text-ink-500 focus-visible:bg-surface focus-visible:outline-2 focus-visible:outline-brand-500"
            />
          </div>
        </form>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <Button asChild variant="ghost" size="icon" className="lg:hidden">
            <Link href="/search" aria-label="Search">
              <Search className="size-5" aria-hidden />
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm" className="hidden lg:inline-flex">
            <Link href="/studio">For creators</Link>
          </Button>
          <Button asChild variant="ghost" size="icon" className="hidden lg:inline-flex">
            <Link href="/account" aria-label="Your account">
              <User className="size-5" aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
