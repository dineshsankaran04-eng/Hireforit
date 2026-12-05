import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { SiteHeader } from "@/components/navigation/site-header";
import { SideNav } from "@/components/navigation/side-nav";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s · Studio · HireForIt" },
  robots: { index: false },
};

/**
 * Creator Studio. Milestone 1 provides the frame only.
 * Milestone 2 adds the server-side check that the visitor owns a creator profile.
 */
export default function StudioLayout({ children }: LayoutProps<"/studio">) {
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
