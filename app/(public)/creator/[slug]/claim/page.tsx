import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { ListingRequestForm } from "@/features/creators/components/listing-request-form";
import { getCreatorPage } from "@/features/creators/queries";
import { getActiveAccount } from "@/lib/auth/guards";
import { loginHref } from "@/lib/auth/safe-next";

export const metadata: Metadata = { title: "Claim or remove a listing", robots: { index: false } };

/** /creator/<slug>/claim (claim the page) or ?request=remove (take it down). Unclaimed listings only. */
export default async function ClaimListingPage({ params, searchParams }: PageProps<"/creator/[slug]/claim">) {
  const [{ slug }, { request }] = await Promise.all([params, searchParams]);
  const creator = await getCreatorPage(slug);
  if (!creator || creator.status !== "published" || !creator.is_unclaimed) notFound();
  const kind = request === "remove" ? "remove" : "claim";
  const back = `/creator/${creator.slug}`;

  if (kind === "remove") {
    return (
      <Container className="max-w-xl pb-16">
        <PageHeader
          title={`Remove ${creator.display_name} from HireForIt`}
          description="If this is your business and you'd rather not be listed, tell us and we'll take the page down within 2 days. You don't need an account."
        />
        <ListingRequestForm creatorId={creator.id} kind="remove" />
      </Container>
    );
  }

  const account = await getActiveAccount();
  return (
    <Container className="max-w-xl pb-16">
      <PageHeader
        title={`Claim ${creator.display_name}`}
        description="Once we've checked it's you, the page becomes yours: add photos, services, prices and the number customers should call or WhatsApp. It's free, with no commission."
      />
      {!account ? (
        <div className="flex flex-col gap-3">
          <p className="text-ink-800">Sign in first, so we know which account to hand the page to.</p>
          <Link href={loginHref(`${back}/claim`)} className={buttonVariants({ size: "lg" })}>
            Sign in to claim
          </Link>
        </div>
      ) : account.creator ? (
        <p className="text-ink-800">
          Your account already has a creator profile. If this listing is also yours,{" "}
          <Link href={`${back}/claim?request=remove`} className="text-brand-500 underline">
            ask us to remove it
          </Link>
          .
        </p>
      ) : (
        <ListingRequestForm creatorId={creator.id} kind="claim" defaultName={account.fullName ?? undefined} />
      )}
    </Container>
  );
}
