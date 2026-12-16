import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { getAdminStats } from "@/features/admin/queries";

export default async function AdminOverviewPage() {
  const s = await getAdminStats();
  const groups = [
    {
      title: "Needs attention",
      items: [
        { label: "Open reports", value: s.open_reports, href: "/admin/reports" },
        { label: "Hidden experiences", value: s.experiences_hidden, href: "/admin/content?status=hidden" },
        { label: "Suspended accounts", value: s.suspended_accounts, href: "/admin/users" },
      ],
    },
    {
      title: "People",
      items: [
        { label: "Accounts", value: s.accounts, href: "/admin/users" },
        { label: "New in the last 7 days", value: s.new_accounts_7d, href: "/admin/users" },
      ],
    },
    {
      title: "Creators and content",
      items: [
        { label: "Published creators", value: s.creators_published },
        { label: "Draft creators", value: s.creators_draft },
        { label: "Suspended creators", value: s.creators_suspended },
        { label: "Published experiences", value: s.experiences_published, href: "/admin/content" },
      ],
    },
    {
      title: "Last 30 days",
      items: [
        { label: "Profile views", value: s.profile_views_30d },
        { label: "Contact taps and plan shares", value: s.contact_taps_30d },
      ],
    },
  ];
  return (
    <>
      <PageHeader
        title="Overview"
        description="Site totals. Every admin action is recorded in the audit log."
      />
      <div className="flex flex-col gap-8">
        {groups.map((g) => (
          <section key={g.title} aria-labelledby={`h-${g.title}`} className="flex flex-col gap-3">
            <h2 id={`h-${g.title}`} className="text-lg font-bold">
              {g.title}
            </h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {g.items.map((i) => {
                const body = (
                  <Card className="h-full transition-shadow hover:shadow-md">
                    <CardBody className="gap-1">
                      <span className="text-3xl font-bold tabular-nums">{i.value}</span>
                      <span className="text-sm text-ink-500">{i.label}</span>
                    </CardBody>
                  </Card>
                );
                return "href" in i && i.href ? (
                  <Link key={i.label} href={i.href} className="rounded-lg focus-visible:outline-2">
                    {body}
                  </Link>
                ) : (
                  <div key={i.label}>{body}</div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
