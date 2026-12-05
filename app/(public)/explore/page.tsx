import type { Metadata } from "next";
import { Compass } from "lucide-react";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Explore" };

export default function ExplorePage() {
  return (
    <Container>
      <PageHeader title="Explore" description="Real work from creators and customers." />
      <EmptyState
        icon={<Compass />}
        title="Nothing to explore yet"
        description="Portfolio and experience images will appear here as a masonry feed."
      />
    </Container>
  );
}
