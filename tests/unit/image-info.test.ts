import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readImageInfo } from "@/lib/media/image-info";
import { isMediaKey, isOwnedMediaKey, mediaKey, newMediaBase } from "@/lib/media/keys";

const fixture = (name: string) => new Uint8Array(readFileSync(`tests/fixtures/images/${name}`));

describe("readImageInfo", () => {
  it.each([
    ["lossy.webp", "webp", 321, 123],
    ["lossless.webp", "webp", 321, 123],
    ["alpha.webp", "webp", 300, 200],
    ["baseline.jpg", "jpeg", 321, 123],
    ["progressive.jpg", "jpeg", 321, 123],
  ])("reads %s", (name, format, width, height) => {
    expect(readImageInfo(fixture(name))).toEqual({ format, width, height });
  });

  it("rejects files that are not images", () => {
    expect(readImageInfo(fixture("fake.webp"))).toBeNull();
    expect(readImageInfo(new Uint8Array())).toBeNull();
  });
});

describe("media keys", () => {
  it("builds keys the validator accepts", () => {
    const base = newMediaBase("portfolio", crypto.randomUUID());
    expect(isMediaKey(mediaKey(base, "d", "webp"))).toBe(true);
    expect(isMediaKey(mediaKey(base, "t", "jpeg"))).toBe(true);
  });

  it("rejects path tricks", () => {
    expect(isMediaKey("../.env.local")).toBe(false);
    expect(isMediaKey(`portfolio/${crypto.randomUUID()}/../../x-d.webp`)).toBe(false);
  });

  it("only treats keys in a creator's own folder as theirs", () => {
    const mine = crypto.randomUUID();
    const key = mediaKey(newMediaBase("avatars", mine), "d", "webp");
    expect(isOwnedMediaKey(key, mine)).toBe(true);
    expect(isOwnedMediaKey(key, crypto.randomUUID())).toBe(false);
    expect(isOwnedMediaKey(`avatars/${mine}/../x-d.webp`, mine)).toBe(false);
  });
});
