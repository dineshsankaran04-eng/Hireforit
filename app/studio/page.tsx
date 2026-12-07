import Link from "next/link";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { PublishCard } from "@/features/studio/components/publish-card";
import { getMyCreatorProfile, listMyPortfolio, listMyServices } from "@/features/studio/queries";
import { requireCreator } from "@/lib/auth/guards";

export default async function StudioOverviewPage() {
  const { creator } = await requireCreator("/studio");
  const [profile, portfolio, services] = await Promise.all([
    getMyCreatorProfile(creator.id),
    listMyPortfolio(creator.id),
    listMyServices(creator.id),
  ]);
  if (!profile) return null;
  const stats = [
    { label: "Portfolio photos", value: portfolio.length, href: "/studio/portfolio" },
    { label: "Services", value: services.length, href: "/studio/services" },
    { label: "Packages", value: services.reduce((n, s) => n + s.packageCount, 0), href: "/studio/services" },
  ];
  return (
    <>
      <PageHeader
        title={`Hi, ${profile.display_name}`}
        description="Set up your profile, portfolio and services. Views and contact clicks arrive with analytics in Milestone 7."
      />
      <div className="flex flex-col gap-6">
        <PublishCard status={profile.status} slug={profile.slug} gaps={profile.gaps} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className="rounded-xl focus-visible:outline-2">
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardBody className="gap-1">
                  <span className="text-3xl font-bold">{s.value}</span>
                  <span className="text-sm text-ink-500">{s.label}</span>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
