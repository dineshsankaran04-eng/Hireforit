import type { Metadata } from "next";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { ModerationForm } from "@/features/admin/components/moderation-form";
import { StatusBadge } from "@/features/admin/components/status-badge";
import { listUsers, USERS_PER_PAGE } from "@/features/admin/queries";
import { formatPostedDate } from "@/features/experiences/format";

export const metadata: Metadata = { title: "Users" };

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const page = Math.max(1, Math.min(1000, Number.parseInt(String(sp.page ?? "1"), 10) || 1));
  const { users, total } = await listUsers(q, page);
  const pages = Math.max(1, Math.ceil(total / USERS_PER_PAGE));
  const pageHref = (n: number) =>
    `/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;

  return (
    <>
      <PageHeader
        title="Users"
        description="Search by name, email or creator name. Suspending an account also suspends its creator profile."
      />
      <div className="flex flex-col gap-4">
        <form role="search" action="/admin/users" className="flex max-w-md gap-2">
          <label htmlFor="user-search" className="sr-only">
            Search people
          </label>
          <Input
            id="user-search"
            name="q"
            defaultValue={q}
            placeholder="Name, email or creator"
            type="search"
          />
          <Button type="submit" variant="secondary">
            <Search /> Search
          </Button>
        </form>
        <p className="text-sm text-ink-500" aria-live="polite">
          {total} {total === 1 ? "person" : "people"}
          {q ? ` matching “${q}”` : ""}
        </p>
        {users.length === 0 ? (
          <EmptyState icon={<Users />} title="No one found" description="Try a different name or email." />
        ) : (
          <ul className="flex flex-col gap-3">
            {users.map((u) => (
              <li key={u.id}>
                <Card>
                  <CardBody className="gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold">{u.full_name || "No name yet"}</span>
                        <StatusBadge status={u.status} />
                        {u.is_admin ? <Badge tone="brand">Admin</Badge> : null}
                      </div>
                      <span className="text-sm break-all text-ink-500">{u.email}</span>
                      <span className="text-sm text-ink-500">Joined {formatPostedDate(u.created_at)}</span>
                      {u.creator_id ? (
                        <span className="flex flex-wrap items-center gap-2 text-sm">
                          Creator:
                          <Link href={`/creator/${u.creator_slug}`} className="font-semibold hover:underline">
                            {u.creator_name}
                          </Link>
                          <StatusBadge status={u.creator_status} />
                        </span>
                      ) : null}
                    </div>
                    {u.is_admin ? null : (
                      <div className="flex flex-col gap-3 lg:w-80">
                        <ModerationForm
                          kind="account"
                          target={u.id}
                          decisions={[u.status === "suspended" ? "restore" : "suspend"]}
                          label={`Account of ${u.full_name}`}
                        />
                        {u.creator_id && u.status !== "suspended" ? (
                          <ModerationForm
                            kind="creator"
                            target={u.creator_id}
                            decisions={[u.creator_status === "suspended" ? "restore" : "suspend"]}
                            label={`Creator profile of ${u.full_name}`}
                          />
                        ) : null}
                      </div>
                    )}
                  </CardBody>
                </Card>
              </li>
            ))}
          </ul>
        )}
        {pages > 1 ? (
          <nav aria-label="Pages" className="flex items-center gap-3 text-sm">
            {page > 1 ? (
              <Link href={pageHref(page - 1)} className="font-semibold text-brand-600 hover:underline">
                Previous
              </Link>
            ) : null}
            <span>
              Page {page} of {pages}
            </span>
            {page < pages ? (
              <Link href={pageHref(page + 1)} className="font-semibold text-brand-600 hover:underline">
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </>
  );
}
