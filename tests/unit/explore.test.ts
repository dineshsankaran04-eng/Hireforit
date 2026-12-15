import { describe, expect, it } from "vitest";
import { encodeCursor, parseCategory, parseCursor } from "@/features/explore/cursor";
import { distribute } from "@/features/explore/masonry";

const sq = (id: string) => ({ id, width: 100, height: 100 });
const tall = (id: string) => ({ id, width: 100, height: 300 });

describe("distribute", () => {
  it("fills the shortest column first", () => {
    const cols = distribute([tall("a"), sq("b"), sq("c"), sq("d")], 2);
    expect(cols.map((c) => c.map((i) => i.id))).toEqual([["a"], ["b", "c", "d"]]);
  });

  it("never moves items already placed when more are appended", () => {
    const first = [tall("a"), sq("b"), sq("c")];
    const before = distribute(first, 3);
    const after = distribute([...first, sq("d"), tall("e")], 3);
    before.forEach((col, i) => expect(after[i]!.slice(0, col.length)).toEqual(col));
  });

  it("returns empty columns for no items", () => {
    expect(distribute([], 4)).toEqual([[], [], [], []]);
  });
});

describe("feed cursor", () => {
  const item = { created_at: "2026-12-15T15:24:46.992906+00:00", id: "6f1c2b8e-4d4a-4b8f-9a51-2f7e0c9d1a33" };

  it("round-trips with microseconds intact", () => {
    expect(parseCursor(encodeCursor(item))).toEqual({ createdAt: item.created_at, id: item.id });
  });

  it("rejects malformed cursors", () => {
    expect(parseCursor("nope")).toBeUndefined();
    expect(parseCursor(`${item.created_at}~not-a-uuid`)).toBeUndefined();
    expect(parseCursor(["array"])).toBeUndefined();
    expect(parseCursor(undefined)).toBeUndefined();
  });

  it("accepts only slug-shaped categories", () => {
    expect(parseCategory("makeup-artists")).toBe("makeup-artists");
    expect(parseCategory("Robert'); drop")).toBeUndefined();
    expect(parseCategory(["a", "b"])).toBeUndefined();
  });
});
