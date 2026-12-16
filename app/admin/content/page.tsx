import type { Metadata } from "next";
import Link from "next/link";
import { Star } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { FilterTabs } from "@/features/admin/components/filter-tabs";
import { ModerationForm } from "@/features/admin/components/moderation-form";
import { StatusBadge } from "@/features/admin/components/status-badge";
import { EXPERIENCE_FILTERS, listAdminExperiences, type ExperienceFilter } from "@/features/admin/queries";
import type { Decision } from "@/features/admin/schema";
import { formatPostedDate } from "@/features/experiences/format";

export const metadata: Metadata = { title: "Content" };

const FILTER_LABEL: Record<ExperienceFilter, string> = {
  all: "All",
  hidden: "Hidden",
  published: "Published",
  removed: "Removed",
};

const decisionsFor = (status: string): Decision[] =>
  status === "published" ? ["hide", "remove"] : status === "hidden" ? ["publish", "remove"] : ["publish"];

export default async function AdminContentPage({ searchParams }: PageProps<"/admin/content">) {
  const raw = (await searchParams).status;
  const filter = (EXPERIENCE_FILTERS as readonly unknown[]).includes(raw) ? (raw as ExperienceFilter) : "all";
  const experiences = await listAdminExperiences(filter);
  return (
    <>
      <PageHeader
        title="Content"
        description="Customer experiences, newest first, with hidden ones at the top. Portfolio photos are moderated from their reports."
      />
      <div className="flex flex-col gap-4">
        <FilterTabs
          label="Experience status"
          items={EXPERIENCE_FILTERS.map((f) => ({
            href: f === "all" ? "/admin/content" : `/admin/content?status=${f}`,
            label: FILTER_LABEL[f],
            current: f === filter,
          }))}
        />
        {experiences.length === 0 ? (
          <EmptyState icon={<Star />} title="Nothing here" description="No experiences match this filter." />
        ) : (
          <ul className="flex flex-col gap-3">
            {experiences.map((e) => (
              <li key={e.id}>
                <Card>
                  <CardBody className="gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/experiences/${e.id}`} className="font-bold hover:text-brand-600">
                          {e.title}
                        </Link>
                        <StatusBadge status={e.status} />
                      </div>
                      <p className="text-sm text-ink-500">
                        By {e.author_name} about{" "}
                        <Link href={`/creator/${e.creator_slug}`} className="hover:underline">
                          {e.creator_name}
                        </Link>{" "}
                        · {formatPostedDate(e.created_at)} · {e.photo_count}{" "}
                        {e.photo_count === 1 ? "photo" : "photos"} · {e.report_count}{" "}
                        {e.report_count === 1 ? "report" : "reports"}
                      </p>
                    </div>
                    <div className="md:w-72">
                      <ModerationForm
                        kind="experience"
                        target={e.id}
                        decisions={decisionsFor(e.status)}
                        label={`Moderate ${e.title}`}
                      />
                    </div>
                  </CardBody>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
