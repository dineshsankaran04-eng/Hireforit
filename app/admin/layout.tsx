import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { SiteHeader } from "@/components/navigation/site-header";
import { SideNav } from "@/components/navigation/side-nav";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · HireForIt" },
  robots: { index: false },
};

/**
 * Admin area. Milestone 1 provides the frame only.
 * Milestone 2 adds the server-side admin check (profiles.is_admin) before anything renders.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <DashboardShell title="Admin" nav={<SideNav area="admin" />}>
          {children}
        </DashboardShell>
      </main>
    </>
  );
}
