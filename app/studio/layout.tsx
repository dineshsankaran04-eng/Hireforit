import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { SiteHeader } from "@/components/navigation/site-header";
import { SideNav } from "@/components/navigation/side-nav";
import { requireCreator } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s · Studio · HireForIt" },
  robots: { index: false },
};

/**
 * Creator Studio. Only people with a creator profile get in: visitors go to
 * sign-in, customers are offered creator onboarding. Each page and action
 * checks ownership again, and RLS enforces it in the database.
 */
export default async function StudioLayout({ children }: LayoutProps<"/studio">) {
  await requireCreator("/studio");
  return (
    <>
      <SiteHeader />
      <main id="main">
        <DashboardShell title="Creator studio" nav={<SideNav area="studio" />}>
          {children}
        </DashboardShell>
      </main>
    </>
  );
}
