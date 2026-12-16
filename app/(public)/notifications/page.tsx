import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { NotificationList } from "@/features/experiences/components/notification-list";
import { listNotifications } from "@/features/experiences/queries";
import { requireAccount } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

export default async function NotificationsPage() {
  const account = await requireAccount("/notifications");
  const notifications = await listNotifications(account.id);
  return (
    <Container className="max-w-3xl pb-12">
      <PageHeader title="Notifications" />
      <NotificationList notifications={notifications} />
    </Container>
  );
}
