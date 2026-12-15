import { z } from "@/lib/config/zod";

/**
 * Explore pages continue from the last item shown: its created_at and id, joined
 * by "~". Kept as text (not a Date) so microseconds survive the round trip.
 */
const cursorSchema = z.tuple([z.iso.datetime({ offset: true }), z.uuid()]);

export type FeedCursor = { createdAt: string; id: string };

export function encodeCursor(item: { created_at: string; id: string }): string {
  return `${item.created_at}~${item.id}`;
}

export function parseCursor(value: unknown): FeedCursor | undefined {
  if (typeof value !== "string") return undefined;
  const parsed = cursorSchema.safeParse(value.split("~"));
  return parsed.success ? { createdAt: parsed.data[0], id: parsed.data[1] } : undefined;
}

const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(60);

export function parseCategory(value: unknown): string | undefined {
  const parsed = slugSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
