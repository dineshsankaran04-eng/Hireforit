import type { Metadata } from "next";
import Link from "next/link";
import { Bell, LayoutDashboard, Pencil, Sparkles } from "lucide-react";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { DeleteForm } from "@/features/account/components/delete-form";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { formatPostedDate } from "@/features/experiences/format";
import { listMyExperiences } from "@/features/experiences/queries";
import { listCities } from "@/features/onboarding/queries";
import { requireOnboardedAccount } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function AccountPage() {
  const account = await requireOnboardedAccount("/account");
  const [cities, experiences] = await Promise.all([listCities(), listMyExperiences(account.id)]);
  const city = cities.find((c) => c.id === account.cityId)?.name;

  return (
    <Container className="max-w-3xl">
      <PageHeader title={account.fullName ?? "Your account"} description={account.email ?? undefined} />
      <div className="flex flex-col gap-4">
        <Card>
          <CardBody className="gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg">Your details</h2>
              <Button asChild variant="secondary" size="sm">
                <Link href="/onboarding?next=/account">
                  <Pencil /> Edit
                </Link>
              </Button>
            </div>
            <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
              <dt className="text-ink-500">Name</dt>
              <dd className="font-semibold">{account.fullName}</dd>
              <dt className="text-ink-500">Email</dt>
              <dd className="font-semibold break-all">{account.email}</dd>
              <dt className="text-ink-500">City</dt>
              <dd className="font-semibold">{city ?? "Not set"}</dd>
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg">Your experiences</h2>
              <Button asChild variant="ghost" size="sm">
                <Link href="/notifications">
                  <Bell /> Notifications
                </Link>
              </Button>
            </div>
            {experiences.length ? (
              <ul className="flex flex-col divide-y divide-line">
                {experiences.map((e) => (
                  <li key={e.id}>
                    <Link
                      href={`/experiences/${e.id}`}
                      className="flex items-center justify-between gap-3 py-3 hover:text-brand-600"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-semibold">{e.title}</span>
                        <span className="text-sm text-ink-500">
                          About {e.creator?.display_name} · {formatPostedDate(e.created_at)}
                        </span>
                      </span>
                      {e.status !== "published" ? <Badge tone="warning">Hidden</Badge> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-500">
                Worked with a creator? Open their page and tap “Share your experience”.
              </p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody className="gap-3">
            {account.creator ? (
              <>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg">{account.creator.displayName}</h2>
                  <Badge tone={account.creator.status === "published" ? "success" : "neutral"}>
                    {account.creator.status === "published" ? "Published" : "Draft"}
                  </Badge>
                </div>
                <p className="text-sm text-ink-500">
                  Manage your profile, portfolio and services in your studio.
                </p>
                <Button asChild className="self-start">
                  <Link href="/studio">
                    <LayoutDashboard /> Open creator studio
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <h2 className="text-lg">Are you a creator?</h2>
                <p className="text-sm text-ink-500">
                  Photographers, makeup artists, mehndi artists and more can show their work here for free.
                </p>
                <Button asChild variant="cta" className="self-start">
                  <Link href="/onboarding/creator">
                    <Sparkles /> Become a creator
                  </Link>
                </Button>
              </>
            )}
          </CardBody>
        </Card>

        <SignOutButton />

        <Card id="delete-account" className="mt-6 scroll-mt-24 border-danger/30">
          <CardBody className="gap-3">
            <h2 className="text-lg">Delete your account</h2>
            <p className="text-sm text-ink-500">
              This permanently removes your account, saved creators, plans, experiences and notifications
              {account.creator ? ", and your creator profile with its portfolio and services" : ""}. This
              can&apos;t be undone.
            </p>
            {account.isAdmin ? (
              <p className="text-sm font-semibold">Admin accounts can&apos;t be deleted here.</p>
            ) : (
              <DeleteForm what="account" label="Delete my account" />
            )}
          </CardBody>
        </Card>
      </div>
    </Container>
  );
}
