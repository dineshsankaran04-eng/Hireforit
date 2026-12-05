import { fromPrice, startingFrom } from "@/lib/format/price";
import { cn } from "@/lib/utils/cn";

type PriceProps = {
  amount: number;
  /** "long": "Starting from ₹X" (profiles, services). "short": "From ₹X" (cards). */
  format?: "long" | "short";
  className?: string;
};

export function Price({ amount, format = "long", className }: PriceProps) {
  return (
    <span className={cn("font-semibold text-ink-900", className)}>
      {format === "long" ? startingFrom(amount) : fromPrice(amount)}
    </span>
  );
}
