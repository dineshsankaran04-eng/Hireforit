import type { Metadata } from "next";
import { Star } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/states";
import { ExperienceCard } from "@/features/experiences/components/experience-card";
import { getExperienceSummary, listExperiences } from "@/features/experiences/queries";
import { requireCreator } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Experiences" };

export default async function StudioExperiencesPage() {
  const { creator } = await requireCreator("/studio/experiences");
  const [experiences, summary] = await Promise.all([
    listExperiences({ creatorId: creator.id, limit: 50 }),
    getExperienceSummary(creator.id),
  ]);
  return (
    <>
      <PageHeader
        title="Experiences"
        description="What customers say about you. Only the author can edit an experience; you can report one that breaks the rules from its page."
      />
      {summary.count ? (
        <p className="mb-4 text-sm text-ink-500">
          {summary.average != null ? `${summary.average.toFixed(1)} average · ` : ""}
          {summary.count} {summary.count === 1 ? "experience" : "experiences"}
        </p>
      ) : null}
      {experiences.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {experiences.map((e) => (
            <li key={e.id}>
              <ExperienceCard experience={e} showCreator={false} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<Star />}
          title="No experiences yet"
          description="When customers share an experience about you, it shows here and on your profile."
        />
      )}
    </>
  );
}
