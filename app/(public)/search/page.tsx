import type { Metadata } from "next";
import { Search } from "lucide-react";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage() {
  return (
    <Container>
      <PageHeader title="Search" description="Find creators by name, category, service or city." />
      <EmptyState
        icon={<Search />}
        title="Search is being built"
        description="Results with filters for category, city and price arrive in Milestone 4."
      />
    </Container>
  );
}
