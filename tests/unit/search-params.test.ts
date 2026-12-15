import { describe, expect, it } from "vitest";
import { parseSearchParams, searchHref } from "@/features/discovery/params";

describe("search params", () => {
  it("keeps valid filters", () => {
    expect(
      parseSearchParams({
        q: " wedding ",
        category: "photographers",
        city: "chennai",
        max: "25000",
        sort: "price_asc",
        page: "2",
      }),
    ).toEqual({
      q: "wedding",
      category: "photographers",
      city: "chennai",
      max: 25000,
      sort: "price_asc",
      page: 2,
      specialty: undefined,
    });
  });

  it("drops bad values instead of failing", () => {
    const f = parseSearchParams({
      category: "DROP TABLE",
      max: "-5",
      sort: "evil",
      page: "999",
      q: ["a", "b"],
    });
    expect(f).toMatchObject({ category: undefined, max: undefined, sort: undefined, page: 1, q: "a" });
  });

  it("treats empty form fields as unset", () => {
    expect(parseSearchParams({ q: "", max: "", city: "chennai", specialty: "" })).toMatchObject({
      max: undefined,
      city: "chennai",
      q: undefined,
    });
  });

  it("builds clean links", () => {
    expect(searchHref("/search", { q: "mehndi", page: 1, city: "" })).toBe("/search?q=mehndi");
    expect(searchHref("/category/photographers", { city: "chennai", page: 3 })).toBe(
      "/category/photographers?city=chennai&page=3",
    );
  });
});
