import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { ExperienceForm } from "@/features/experiences/components/experience-form";
import { getCreatorForExperience, getExperience } from "@/features/experiences/queries";
import { listCities } from "@/features/onboarding/queries";
import { requireAccount } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Edit your experience", robots: { index: false } };

export default async function EditExperiencePage({ params }: PageProps<"/experiences/[id]/edit">) {
  const { id } = await params;
  await requireAccount(`/experiences/${id}/edit`);
  const experience = await getExperience(id);
  if (!experience?.is_mine) notFound();
  const [creator, cities] = await Promise.all([
    getCreatorForExperience(experience.creator_slug),
    listCities(),
  ]);

  return (
    <Container className="max-w-3xl pb-12">
      <PageHeader title="Edit your experience" description={`About ${experience.creator_name}.`} />
      <ExperienceForm
        experienceId={experience.id}
        creatorName={experience.creator_name}
        services={creator?.services ?? []}
        cities={cities}
        defaults={{
          title: experience.title,
          body: experience.body,
          rating: experience.rating ? String(experience.rating) : "",
          serviceId: experience.service_id ?? "",
          cityId: experience.city_id ?? "",
        }}
      />
    </Container>
  );
}
