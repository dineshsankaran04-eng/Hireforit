import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export function Logo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <Link
      href="/"
      className={cn(
        "text-xl font-extrabold tracking-tight",
        onDark ? "text-white" : "text-brand-500",
        className,
      )}
      aria-label="HireForIt home"
    >
      Hireforit<span className="text-accent-500">.</span>
    </Link>
  );
}
