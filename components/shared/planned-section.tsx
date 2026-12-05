import { Construction } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/states";

/** Honest placeholder for a dashboard section that a later milestone builds. */
export function PlannedSection({ title, milestone }: { title: string; milestone: number }) {
  return (
    <>
      <PageHeader title={title} />
      <EmptyState
        icon={<Construction />}
        title="Not built yet"
        description={`This section is scheduled for Milestone ${milestone}.`}
      />
    </>
  );
}
