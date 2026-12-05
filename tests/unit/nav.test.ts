import { describe, expect, it } from "vitest";
import { isActive, primaryNav, studioNav } from "@/components/navigation/nav-items";

describe("navigation", () => {
  it("matches Home only on the exact root path", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/explore", "/")).toBe(false);
  });

  it("matches sub-pages of a section", () => {
    expect(isActive("/explore/abc", "/explore")).toBe(true);
    expect(isActive("/explorer", "/explore")).toBe(false);
  });

  it("keeps the four customer tabs from the designs", () => {
    expect(primaryNav.map((i) => i.label)).toEqual(["Home", "Explore", "Saved", "Profile"]);
  });

  it("lists every Studio section from the PRD", () => {
    expect(studioNav).toHaveLength(8);
  });
});
