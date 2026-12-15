import "server-only";
import { cache } from "react";
import { z } from "@/lib/config/zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { queryFailed } from "@/lib/supabase/query-error";
import { encodeCursor, type FeedCursor } from "./cursor";
import type { FeedItem } from "./masonry";

export const FEED_PAGE_SIZE = 24;

export type FeedPage = { items: FeedItem[]; nextCursor: string | null };

/** One page of the feed, newest first, optionally limited to a category. */
export async function listExplorePage(options: {
  category?: string;
  cursor?: FeedCursor;
}): Promise<FeedPage> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("explore_feed", {
    category_slug: options.category,
    before_created: options.cursor?.createdAt,
    before_id: options.cursor?.id,
    page_size: FEED_PAGE_SIZE,
  });
  if (error) throw queryFailed("listExplorePage", error);
  const items = data ?? [];
  const last = items.at(-1);
  return { items, nextCursor: items.length === FEED_PAGE_SIZE && last ? encodeCursor(last) : null };
}

const isId = (id: string) => z.uuid().safeParse(id).success;

export type ExploreService = { name: string; slug: string; starting_price_inr: number };

/** An image with its attribution, or null when it isn't public (or the id is malformed). */
export const getExploreItem = cache(async (id: string) => {
  if (!isId(id)) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("explore_item", { item_id: id });
  if (error) throw queryFailed("getExploreItem", error);
  const item = data?.[0];
  if (!item) return null;
  return { ...item, services: (item.services ?? []) as ExploreService[] };
});

export async function listRelatedItems(id: string) {
  if (!isId(id)) return [];
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("explore_related", { item_id: id, max_items: 12 });
  if (error) throw queryFailed("listRelatedItems", error);
  return data ?? [];
}
