import type { Metadata } from "next";
import { User } from "lucide-react";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function AccountPage() {
  return (
    <Container>
      <PageHeader title="Your account" />
      <EmptyState
        icon={<User />}
        title="Sign in coming soon"
        description="Email and Google sign-in arrive in Milestone 2."
      />
    </Container>
  );
}
