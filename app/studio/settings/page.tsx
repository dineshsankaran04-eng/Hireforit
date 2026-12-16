import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { DeleteForm } from "@/features/account/components/delete-form";
import { requireCreator } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Settings" };

export default async function StudioSettingsPage() {
  const { creator } = await requireCreator("/studio/settings");
  return (
    <>
      <PageHeader title="Settings" description="Your public address and what happens to your profile." />
      <div className="flex max-w-2xl flex-col gap-4">
        <Card>
          <CardBody className="gap-2">
            <h2 className="text-lg leading-tight font-bold">Profile address</h2>
            <p className="text-sm text-ink-500">
              Your profile lives at{" "}
              <Link
                href={`/creator/${creator.slug}`}
                className="font-semibold text-brand-600 hover:underline"
              >
                /creator/{creator.slug}
              </Link>
              . You can change it, and your name, on the{" "}
              <Link href="/studio/profile" className="font-semibold text-brand-600 hover:underline">
                Profile
              </Link>{" "}
              page.
            </p>
          </CardBody>
        </Card>

        <Card className="border-danger/30">
          <CardBody className="gap-3">
            <h2 className="text-lg leading-tight font-bold">Delete creator profile</h2>
            <p className="text-sm text-ink-500">
              This removes your profile, portfolio, services and the customer experiences about you, and
              deletes their photos. Your customer account stays, with your saved creators and plans. This
              can&apos;t be undone.
            </p>
            {creator.status === "suspended" ? (
              <p className="text-sm font-semibold">
                Your profile is suspended, so it can&apos;t be deleted here. Please contact us.
              </p>
            ) : (
              <DeleteForm what="creator" label="Delete creator profile" />
            )}
          </CardBody>
        </Card>

        <p className="text-sm text-ink-500">
          Want to delete your whole account instead? Go to{" "}
          <Link href="/account#delete-account" className="font-semibold text-brand-600 hover:underline">
            your account
          </Link>
          .
        </p>
      </div>
    </>
  );
}
