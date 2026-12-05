import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Saved", robots: { index: false } };

export default function SavedPage() {
  return (
    <Container>
      <PageHeader title="Saved" />
      <EmptyState
        icon={<Heart />}
        title="No saved creators yet"
        description="Tap the heart on a creator to keep them here. Signing in arrives in Milestone 2."
      />
    </Container>
  );
}
