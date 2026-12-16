import { Badge } from "@/components/ui/badge";

const TONE: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  published: "success",
  active: "success",
  open: "warning",
  hidden: "warning",
  draft: "neutral",
  dismissed: "neutral",
  actioned: "neutral",
  removed: "danger",
  suspended: "danger",
};

/** A content, report or account status as a coloured label (the word carries the meaning). */
export function StatusBadge({ status }: { status: string | null }) {
  if (!status) return <Badge tone="neutral">Deleted</Badge>;
  return <Badge tone={TONE[status] ?? "neutral"}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
}
