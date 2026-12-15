"use server";

import { parseCategory, parseCursor } from "./cursor";
import { listExplorePage, type FeedPage } from "./queries";

/**
 * Next page of the Explore feed for infinite scroll. Read-only and public: it
 * returns only what the feed page itself shows to visitors.
 */
export async function loadExplorePage(category: unknown, cursor: unknown): Promise<FeedPage> {
  const after = parseCursor(cursor);
  if (!after) return { items: [], nextCursor: null };
  return listExplorePage({ category: parseCategory(category), cursor: after });
}
