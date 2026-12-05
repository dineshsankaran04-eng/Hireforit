import { notFound } from "next/navigation";
import { PlannedSection } from "@/components/shared/planned-section";
import { studioNav } from "@/components/navigation/nav-items";

/** Which milestone builds each Studio section (docs/ROADMAP.md). */
const plannedMilestone: Record<string, number> = {
  profile: 3,
  portfolio: 3,
  services: 3,
  experiences: 6,
  notifications: 6,
  analytics: 7,
  settings: 7,
};

export function generateStaticParams() {
  return studioNav.filter((i) => i.href !== "/studio").map((i) => ({ section: i.href.split("/").pop()! }));
}

export default async function StudioSectionPage({ params }: PageProps<"/studio/[section]">) {
  const { section } = await params;
  const item = studioNav.find((i) => i.href === `/studio/${section}`);
  const milestone = plannedMilestone[section];
  if (!item || milestone === undefined) notFound();
  return <PlannedSection title={item.label} milestone={milestone} />;
}
