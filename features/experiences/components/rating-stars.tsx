import { Star } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Read-only 1–5 star rating. Ratings are the author's opinion, never "verified". */
export function RatingStars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={`Rated ${rating} out of 5`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={cn("size-4", n <= rating ? "fill-accent-500 text-accent-500" : "text-ink-300")}
        />
      ))}
    </span>
  );
}
