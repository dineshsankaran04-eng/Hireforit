import type { Metadata } from "next";
import Link from "next/link";
import { ScrollText } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { listAuditLog } from "@/features/admin/queries";

export const metadata: Metadata = { title: "Audit log" };

const when = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

/** "experience.hidden" → "Experience hidden". */
const describe = (action: string) => {
  const text = action.replace(/[._]/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export default async function AdminAuditPage({ searchParams }: PageProps<"/admin/audit">) {
  const page = Math.max(
    1,
    Math.min(1000, Number.parseInt(String((await searchParams).page ?? "1"), 10) || 1),
  );
  const { entries, hasMore } = await listAuditLog(page);
  return (
    <>
      <PageHeader
        title="Audit log"
        description="Every admin action, newest first. Entries can't be edited or deleted."
      />
      {entries.length === 0 ? (
        <EmptyState icon={<ScrollText />} title="No admin actions yet" />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="border-b border-line bg-surface-muted">
                <tr>
                  <th scope="col" className="p-3 font-bold">
                    When (IST)
                  </th>
                  <th scope="col" className="p-3 font-bold">
                    Admin
                  </th>
                  <th scope="col" className="p-3 font-bold">
                    Action
                  </th>
                  <th scope="col" className="p-3 font-bold">
                    Note
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className="border-b border-line align-top last:border-0">
                    <td className="p-3 whitespace-nowrap tabular-nums">
                      {when.format(new Date(e.created_at))}
                    </td>
                    <td className="p-3">{e.admin?.full_name ?? "Former admin"}</td>
                    <td className="p-3">
                      <span className="font-semibold">{describe(e.action)}</span>
                      {e.target_id ? (
                        <span className="block font-mono text-xs text-ink-500">{e.target_id}</span>
                      ) : null}
                    </td>
                    <td className="p-3 break-words text-ink-500">{e.note ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <nav aria-label="Pages" className="mt-4 flex gap-4 text-sm">
        {page > 1 ? (
          <Link
            href={`/admin/audit?page=${page - 1}`}
            className="font-semibold text-brand-600 hover:underline"
          >
            Newer
          </Link>
        ) : null}
        {hasMore ? (
          <Link
            href={`/admin/audit?page=${page + 1}`}
            className="font-semibold text-brand-600 hover:underline"
          >
            Older
          </Link>
        ) : null}
      </nav>
    </>
  );
}
