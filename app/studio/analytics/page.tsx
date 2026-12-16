import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody, CardTitle } from "@/components/ui/card";
import { ViewsChart } from "@/features/analytics/components/views-chart";
import { parsePeriod, PERIODS } from "@/features/analytics/period";
import { getCreatorStats } from "@/features/analytics/queries";
import { requireCreator } from "@/lib/auth/guards";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = { title: "Analytics" };

export default async function StudioAnalyticsPage({ searchParams }: PageProps<"/studio/analytics">) {
  await requireCreator("/studio/analytics");
  const days = parsePeriod((await searchParams).days);
  const stats = await getCreatorStats(days);
  if (!stats) return null;

  const tiles = [
    { label: "Profile views", value: stats.profile_views },
    { label: "Portfolio views", value: stats.portfolio_views },
    { label: "Call taps", value: stats.call_taps },
    { label: "WhatsApp taps", value: stats.whatsapp_taps },
    { label: "Plans shared with you", value: stats.plan_shares },
  ];
  const lasting = [
    { label: "Saved by customers", value: stats.saves },
    { label: "Customer experiences", value: stats.experiences },
    { label: "Average rating", value: stats.average_rating === null ? "–" : `${stats.average_rating} / 5` },
  ];

  return (
    <>
      <PageHeader
        title="Analytics"
        description="How customers find and contact you. Each person counts once a day, and your own visits don't count."
      />
      <div className="flex flex-col gap-6">
        <nav aria-label="Period" className="flex w-fit gap-1 rounded-lg bg-surface-muted p-1">
          {PERIODS.map((p) => (
            <Link
              key={p}
              href={`/studio/analytics?days=${p}`}
              aria-current={p === days ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-bold focus-visible:outline-2",
                p === days ? "bg-surface shadow-sm" : "text-ink-500 hover:text-ink-800",
              )}
            >
              {p} days
            </Link>
          ))}
        </nav>

        <section aria-labelledby="period-heading" className="flex flex-col gap-3">
          <h2 id="period-heading" className="text-lg font-bold">
            Last {days} days
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            {tiles.map((t) => (
              <Card key={t.label}>
                <CardBody className="gap-1">
                  <p className="order-2 text-sm text-ink-500">{t.label}</p>
                  <p className="order-1 text-3xl font-bold tabular-nums">{t.value}</p>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>

        <Card>
          <CardBody className="gap-4">
            <CardTitle>Profile views per day</CardTitle>
            <ViewsChart daily={stats.daily} />
          </CardBody>
        </Card>

        <section aria-labelledby="overall-heading" className="flex flex-col gap-3">
          <h2 id="overall-heading" className="text-lg font-bold">
            All time
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {lasting.map((t) => (
              <Card key={t.label}>
                <CardBody className="gap-1">
                  <p className="order-2 text-sm text-ink-500">{t.label}</p>
                  <p className="order-1 text-3xl font-bold tabular-nums">{t.value}</p>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
