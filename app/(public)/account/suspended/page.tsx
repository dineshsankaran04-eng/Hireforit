import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/ui/states";
import { SignOutButton } from "@/features/auth/components/sign-out-button";

export const metadata: Metadata = { title: "Account suspended", robots: { index: false } };

export default function SuspendedPage() {
  return (
    <Container>
      <EmptyState
        icon={<ShieldAlert />}
        title="Your account is suspended"
        description="You can still browse HireForIt, but you can't post, save or contact creators. If you think this is a mistake, contact support."
        action={<SignOutButton variant="secondary" />}
      />
    </Container>
  );
}
