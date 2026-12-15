import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { PlanActions } from "@/features/plans/components/plan-actions";
import { formatEventDate, planText, servicePath, summaryFromSnapshot } from "@/features/plans/estimate";
import { listMyPlans } from "@/features/plans/queries";
import { requireOnboardedAccount } from "@/lib/auth/guards";
import { absoluteUrl } from "@/lib/config/site-url";
import { formatInr } from "@/lib/format/price";

export const metadata: Metadata = { title: "My plans", robots: { index: false } };

export default async function PlansPage() {
  const account = await requireOnboardedAccount("/plans");
  const plans = await listMyPlans(account.id);

  return (
    <Container className="max-w-3xl pb-10">
      <PageHeader
        title="My plans"
        description="Package plans you've made. Estimates only: the creator confirms the final price."
      />
      {plans.length ? (
        <ul className="flex flex-col gap-4">
          {plans.map((plan) => {
            const s = plan.snapshot;
            const path = servicePath(s);
            const summary = summaryFromSnapshot(s, plan, path ? absoluteUrl(path) : undefined);
            return (
              <li key={plan.id}>
                <Card>
                  <CardBody className="gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg">
                          {path ? (
                            <Link href={path} className="hover:text-brand-600">
                              {summary.serviceName}
                            </Link>
                          ) : (
                            summary.serviceName
                          )}
                        </h2>
                        <p className="text-sm text-ink-500">
                          {summary.creatorName} · {summary.packageName}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold">{formatInr(plan.estimated_total_inr)}</p>
                        <p className="text-xs text-ink-500">estimate</p>
                      </div>
                    </div>
                    <ul className="flex flex-wrap gap-2 text-sm">
                      {summary.options.map((o) => (
                        <li key={o.label} className="rounded-full bg-surface-muted px-3 py-1">
                          {o.label} {o.price ? `+${formatInr(o.price)}` : ""}
                        </li>
                      ))}
                    </ul>
                    <dl className="grid grid-cols-[7rem_1fr] gap-y-1 text-sm">
                      {plan.event_date ? (
                        <>
                          <dt className="text-ink-500">Event date</dt>
                          <dd>{formatEventDate(plan.event_date)}</dd>
                        </>
                      ) : null}
                      {summary.cityName ? (
                        <>
                          <dt className="text-ink-500">City</dt>
                          <dd>{summary.cityName}</dd>
                        </>
                      ) : null}
                      {plan.notes ? (
                        <>
                          <dt className="text-ink-500">Requirements</dt>
                          <dd className="whitespace-pre-line">{plan.notes}</dd>
                        </>
                      ) : null}
                    </dl>
                    <div className="flex flex-wrap items-center gap-2">
                      {plan.shared_at ? <Badge tone="success">Shared on WhatsApp</Badge> : null}
                      {!plan.package_id ? <Badge tone="warning">Package no longer offered</Badge> : null}
                    </div>
                    <PlanActions
                      planId={plan.id}
                      text={planText(summary)}
                      canShare={Boolean(plan.package_id)}
                    />
                  </CardBody>
                </Card>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          icon={<ClipboardList />}
          title="No plans yet"
          description="Open a creator's service, pick a package and options, and your plan is kept here."
          action={
            <Button asChild variant="secondary">
              <Link href="/search">Find creators</Link>
            </Button>
          }
        />
      )}
      <p className="mt-6 text-xs text-ink-500">
        No payment is collected on HireForIt. Contact does not confirm a booking.
      </p>
    </Container>
  );
}
