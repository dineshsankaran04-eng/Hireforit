import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PortfolioManager } from "@/features/studio/components/portfolio-manager";
import { listMyPortfolio } from "@/features/studio/queries";
import { requireCreator } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Portfolio" };

export default async function StudioPortfolioPage() {
  const { creator } = await requireCreator("/studio/portfolio");
  const items = await listMyPortfolio(creator.id);
  return (
    <>
      <PageHeader
        title="Portfolio"
        description="Your best work, shown on your profile in this order. Only add photos you have the right to share."
      />
      <PortfolioManager items={items} />
    </>
  );
}
