import Link from "next/link";
import { Bell, EyeOff, Star } from "lucide-react";
import { EmptyState } from "@/components/ui/states";
import { cn } from "@/lib/utils/cn";
import { formatPostedDate } from "../format";
import type { NotificationData } from "../queries";
import { MarkNotificationsRead } from "./mark-notifications-read";

function describe(n: NotificationData) {
  const title = n.payload.title ? `“${n.payload.title}”` : "an experience";
  if (n.type === "experience_tagged")
    return { icon: Star, text: `Someone shared an experience about you: ${title}` };
  return {
    icon: EyeOff,
    text: `Your experience ${title} was hidden after several reports. Our team will review it.`,
  };
}

/** In-app inbox (PRD module 14). New items are highlighted, then marked read. */
export function NotificationList({ notifications }: { notifications: NotificationData[] }) {
  const unread = notifications.filter((n) => !n.read_at).length;
  if (!notifications.length) {
    return (
      <EmptyState
        icon={<Bell />}
        title="No notifications yet"
        description="You'll hear here when someone shares an experience about you, or about your own experiences."
      />
    );
  }
  return (
    <>
      <MarkNotificationsRead unread={unread} />
      <ul className="flex flex-col gap-2">
        {notifications.map((n) => {
          const { icon: Icon, text } = describe(n);
          const body = (
            <>
              <Icon className="mt-0.5 size-5 shrink-0 text-brand-500" aria-hidden />
              <span className="flex flex-1 flex-col gap-1">
                <span className={cn(!n.read_at && "font-semibold")}>
                  {!n.read_at ? <span className="sr-only">New: </span> : null}
                  {text}
                </span>
                <span className="text-xs text-ink-500">{formatPostedDate(n.created_at)}</span>
              </span>
              {!n.read_at ? (
                <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-500" aria-hidden />
              ) : null}
            </>
          );
          const className = cn("flex gap-3 rounded-lg border border-line p-4", !n.read_at && "bg-brand-50");
          return (
            <li key={n.id}>
              {n.payload.experience_id ? (
                <Link
                  href={`/experiences/${n.payload.experience_id}`}
                  className={cn(className, "hover:bg-surface-muted")}
                >
                  {body}
                </Link>
              ) : (
                <div className={className}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
