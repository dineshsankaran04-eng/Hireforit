import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { ExperienceForm } from "@/features/experiences/components/experience-form";
import { getCreatorForExperience } from "@/features/experiences/queries";
import { listCities } from "@/features/onboarding/queries";
import { requireOnboardedAccount } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Share your experience", robots: { index: false } };

/** Opened from a creator's page: /experiences/new?creator=<slug>. */
export default async function NewExperiencePage({ searchParams }: PageProps<"/experiences/new">) {
  const { creator: slugParam } = await searchParams;
  const slug = typeof slugParam === "string" && /^[a-z0-9-]{1,80}$/.test(slugParam) ? slugParam : null;
  const account = await requireOnboardedAccount(
    slug ? `/experiences/new?creator=${slug}` : "/experiences/new",
  );

  if (!slug) {
    return (
      <Container className="max-w-3xl">
        <EmptyState
          title="Who is it about?"
          description="Find the creator first, then tap “Share your experience” on their page."
          action={
            <Link href="/search" className={buttonVariants()}>
              Find a creator
            </Link>
          }
        />
      </Container>
    );
  }

  const [creator, cities] = await Promise.all([getCreatorForExperience(slug), listCities()]);
  if (!creator) notFound();

  return (
    <Container className="max-w-3xl pb-12">
      <PageHeader
        title="Share your experience"
        description={`About ${creator.display_name}. It's published right away with your first name and last initial.`}
      />
      {creator.owner_id === account.id ? (
        <EmptyState
          title="This is your own profile"
          description="Experiences come from customers, so you can't share one about yourself."
        />
      ) : (
        <ExperienceForm
          creatorId={creator.id}
          creatorName={creator.display_name}
          services={creator.services}
          cities={cities}
          defaults={{ title: "", body: "", rating: "", serviceId: "", cityId: account.cityId ?? "" }}
        />
      )}
    </Container>
  );
}
