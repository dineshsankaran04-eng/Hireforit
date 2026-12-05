import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { signOut } from "@/features/auth/actions";

export const metadata: Metadata = { title: "Account suspended", robots: { index: false } };

export default function SuspendedPage() {
  return (
    <Container>
      <EmptyState
        icon={<ShieldAlert />}
        title="Your account is suspended"
        description="You can still browse HireForIt, but you can't post, save or contact creators. If you think this is a mistake, contact support."
        action={
          <form action={signOut}>
            <Button type="submit" variant="secondary">
              Sign out
            </Button>
          </form>
        }
      />
    </Container>
  );
}
