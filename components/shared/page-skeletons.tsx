import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/** Shown while a results page loads: the search bar, then compact rows (phones) or cards. */
export function ResultsSkeleton() {
  return (
    <Container className="flex flex-col gap-6 py-6 lg:py-10" aria-busy="true">
      <span className="sr-only" role="status">
        Loading creators…
      </span>
      <Skeleton className="h-9 w-48" />
      <div className="flex gap-2">
        <Skeleton className="h-12 flex-1 rounded-full" />
        <Skeleton className="h-12 w-24 rounded-full" />
      </div>
      <Skeleton className="h-12 rounded-lg" />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex overflow-hidden rounded-lg border border-line sm:flex-col">
            <Skeleton className="h-28 w-32 shrink-0 rounded-none sm:aspect-[4/3] sm:h-auto sm:w-full" />
            <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="mt-auto h-3 w-1/3" />
            </div>
          </li>
        ))}
      </ul>
    </Container>
  );
}
