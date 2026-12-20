import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Heart } from "lucide-react";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { listSavedCreators } from "@/features/creators/queries";
import { CreatorGrid } from "@/features/discovery/components/creator-card";
import { requireOnboardedAccount } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Saved", robots: { index: false } };

export default async function SavedPage() {
  const account = await requireOnboardedAccount("/saved");
  const creators = await listSavedCreators(account.id);
  return (
    <Container className="pb-10">
      <PageHeader
        title="Saved"
        description="Creators you've saved. Only you can see this list."
        actions={
          <Button asChild variant="secondary">
            <Link href="/plans">
              <ClipboardList /> My plans
            </Link>
          </Button>
        }
      />
      {creators.length ? (
        <CreatorGrid creators={creators} label="Saved creators" layout="list" />
      ) : (
        <EmptyState
          icon={<Heart />}
          title="No saved creators yet"
          description="Tap Save on a creator's page to keep them here."
          action={
            <Button asChild variant="secondary">
              <Link href="/search">Find creators</Link>
            </Button>
          }
        />
      )}
    </Container>
  );
}
