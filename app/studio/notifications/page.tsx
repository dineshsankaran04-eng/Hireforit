import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { NotificationList } from "@/features/experiences/components/notification-list";
import { listNotifications } from "@/features/experiences/queries";
import { requireCreator } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Notifications" };

export default async function StudioNotificationsPage() {
  const account = await requireCreator("/studio/notifications");
  const notifications = await listNotifications(account.id);
  return (
    <>
      <PageHeader title="Notifications" description="When customers share experiences about you." />
      <NotificationList notifications={notifications} />
    </>
  );
}
