/** One image in the Explore feed, as the database returns it. */
export type FeedItem = {
  id: string;
  kind: string;
  thumb_path: string;
  width: number;
  height: number;
  caption: string | null;
  created_at: string;
  creator_slug: string;
  creator_name: string;
};

/** Column counts the feed is laid out for: phone, tablet, desktop. */
export const COLUMN_COUNTS = [2, 3, 4] as const;

/**
 * Places each item in the currently shortest column, using its stored shape, so
 * columns stay even without measuring the page. Appending items never moves the
 * ones already placed, so loading more doesn't make the feed jump.
 */
export function distribute<T extends { width: number; height: number }>(items: T[], columns: number): T[][] {
  const cols: T[][] = Array.from({ length: columns }, () => []);
  const heights = new Array<number>(columns).fill(0);
  for (const item of items) {
    const shortest = heights.indexOf(Math.min(...heights));
    cols[shortest]!.push(item);
    heights[shortest]! += item.height / Math.max(item.width, 1);
  }
  return cols;
}
