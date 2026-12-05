import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { SiteHeader } from "@/components/navigation/site-header";
import { SideNav } from "@/components/navigation/side-nav";
import { requireAdmin } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · HireForIt" },
  robots: { index: false },
};

/**
 * Admin area. Non-admins (and visitors) get a 404 so the area isn't advertised.
 * Admins are provisioned manually (docs/DATABASE.md section 8).
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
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
