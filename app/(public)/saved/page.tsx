import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/states";
import { requireOnboardedAccount } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Saved", robots: { index: false } };

export default async function SavedPage() {
  await requireOnboardedAccount("/saved");
  return (
    <Container>
      <PageHeader title="Saved" />
      <EmptyState
        icon={<Heart />}
        title="No saved creators yet"
        description="Tap the heart on a creator to keep them here. Saving arrives with creator profiles in Milestone 4."
      />
    </Container>
  );
}
