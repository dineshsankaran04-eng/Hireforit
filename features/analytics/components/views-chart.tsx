import { cn } from "@/lib/utils/cn";
import type { DailyViews } from "../queries";

const dayLabel = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const fmt = (day: string) => dayLabel.format(new Date(`${day}T00:00:00Z`));

/**
 * Daily profile views as thin bars on one axis, with a hover/focus tooltip per
 * day and the same numbers as a table for screen readers and keyboard users.
 */
export function ViewsChart({ daily }: { daily: DailyViews[] }) {
  const max = Math.max(1, ...daily.map((d) => d.views));
  const peak = daily.reduce<DailyViews | null>((best, d) => (!best || d.views > best.views ? d : best), null);
  const first = daily[0];
  const last = daily[daily.length - 1];
  return (
    <figure className="flex flex-col gap-3">
      <div className="relative flex h-40 items-end gap-[2px] border-b border-line" aria-hidden>
        <span className="absolute top-0 left-0 text-xs text-ink-500">{max}</span>
        <span className="absolute inset-x-0 top-2 border-t border-dashed border-line" />
        {daily.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end">
            <div
              className={cn(
                "w-full rounded-t-[4px] bg-brand-500 transition-colors group-hover:bg-brand-700",
                d.views === 0 && "bg-transparent",
              )}
              style={{ height: `${(d.views / max) * 90}%` }}
            />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md bg-ink-800 px-2 py-1 text-xs whitespace-nowrap text-surface group-hover:block">
              {fmt(d.day)}: {d.views} {d.views === 1 ? "view" : "views"}
            </span>
          </div>
        ))}
      </div>
      {first && last ? (
        <div className="flex justify-between text-xs text-ink-500" aria-hidden>
          <span>{fmt(first.day)}</span>
          <span>{fmt(last.day)}</span>
        </div>
      ) : null}
      <figcaption className="text-sm text-ink-500">
        {peak && peak.views > 0
          ? `Busiest day: ${fmt(peak.day)} with ${peak.views} ${peak.views === 1 ? "view" : "views"}.`
          : "No profile views in this period yet."}
      </figcaption>
      <details className="text-sm">
        <summary className="cursor-pointer text-brand-600">Show as a table</summary>
        <table className="mt-2 w-full max-w-sm text-left">
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="py-1 font-bold">
                Day
              </th>
              <th scope="col" className="py-1 text-right font-bold">
                Profile views
              </th>
            </tr>
          </thead>
          <tbody>
            {daily.map((d) => (
              <tr key={d.day} className="border-b border-line last:border-0">
                <td className="py-1">{fmt(d.day)}</td>
                <td className="py-1 text-right tabular-nums">{d.views}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
