import type { Metadata } from "next";
import Link from "next/link";
import { Flag } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { FilterTabs } from "@/features/admin/components/filter-tabs";
import { ModerationForm } from "@/features/admin/components/moderation-form";
import { StatusBadge } from "@/features/admin/components/status-badge";
import { listReportGroups } from "@/features/admin/queries";
import type { Decision, ModerationKind } from "@/features/admin/schema";
import { formatPostedDate } from "@/features/experiences/format";
import { mediaUrl } from "@/lib/media/url";

export const metadata: Metadata = { title: "Reports" };

const KIND_LABEL: Record<string, string> = {
  experience: "Experience",
  experience_photo: "Experience photo",
  portfolio_item: "Portfolio photo",
  creator: "Creator profile",
};
const REASON_LABEL: Record<string, string> = {
  spam: "Spam",
  fake: "Fake",
  offensive: "Offensive",
  privacy: "Privacy",
  other: "Other",
};

/** Which decisions make sense for a report group, given what the content is now. */
function decisionsFor(kind: string, contentStatus: string | null, open: boolean): Decision[] {
  if (!contentStatus) return open ? ["keep"] : [];
  switch (kind) {
    case "experience":
    case "portfolio_item":
      if (contentStatus === "published") return open ? ["hide", "remove", "keep"] : ["hide", "remove"];
      return contentStatus === "hidden" ? ["publish", "remove"] : ["publish"];
    case "experience_photo":
      return open ? ["remove_photo", "keep"] : ["remove_photo"];
    case "creator":
      if (contentStatus === "suspended") return ["restore"];
      return open ? ["suspend", "keep"] : ["suspend"];
    default:
      return [];
  }
}

export default async function AdminReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const showAll = (await searchParams).show === "all";
  const groups = await listReportGroups(!showAll);
  return (
    <>
      <PageHeader
        title="Reports"
        description="Reports are grouped by what they're about. Experiences with 3 reports are already hidden and wait for your decision."
      />
      <div className="flex flex-col gap-4">
        <FilterTabs
          label="Which reports"
          items={[
            { href: "/admin/reports", label: "Open", current: !showAll },
            { href: "/admin/reports?show=all", label: "All", current: showAll },
          ]}
        />
        {groups.length === 0 ? (
          <EmptyState icon={<Flag />} title="No open reports" description="New reports will appear here." />
        ) : (
          <ul className="flex flex-col gap-4">
            {groups.map((g) => {
              const thumb = mediaUrl(g.thumb_path);
              const open = g.status === "open";
              return (
                <li key={`${g.target_type}:${g.target_id}`}>
                  <Card>
                    <CardBody className="gap-4 md:flex-row md:items-start">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element -- pre-resized thumbnail
                        <img
                          src={thumb}
                          alt=""
                          width={96}
                          height={96}
                          loading="lazy"
                          className="size-24 shrink-0 rounded-md object-cover"
                        />
                      ) : null}
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-bold">{KIND_LABEL[g.target_type] ?? g.target_type}</span>
                          <StatusBadge status={g.content_status} />
                          <span className="text-ink-500">
                            {g.report_count} {g.report_count === 1 ? "report" : "reports"} · last{" "}
                            {formatPostedDate(g.last_reported)}
                          </span>
                          {!open ? <StatusBadge status={g.status} /> : null}
                        </div>
                        <p className="font-semibold">
                          {g.content_status ? (g.title ?? "Untitled") : "Deleted by its owner"}
                          {g.creator_name && g.target_type !== "creator" ? (
                            <span className="font-normal text-ink-500"> · about {g.creator_name}</span>
                          ) : null}
                        </p>
                        <p className="text-sm">
                          Reasons: {g.reasons.map((r) => REASON_LABEL[r] ?? r).join(", ")}
                        </p>
                        {g.details.length ? (
                          <ul className="flex flex-col gap-1 text-sm text-ink-500">
                            {g.details.map((d, i) => (
                              <li key={i} className="border-l-2 border-line pl-2 break-words">
                                “{d}”
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        {g.link && g.content_status ? (
                          <Link
                            href={g.link}
                            className="text-sm font-semibold text-brand-600 hover:underline"
                          >
                            Open it on the site
                          </Link>
                        ) : null}
                      </div>
                      <div className="md:w-72">
                        <ModerationForm
                          kind={g.target_type as ModerationKind}
                          target={g.target_id}
                          decisions={decisionsFor(g.target_type, g.content_status, open)}
                          label={`Decide on ${g.title ?? "this report"}`}
                        />
                      </div>
                    </CardBody>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
