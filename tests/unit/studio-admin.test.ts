import { describe, expect, it } from "vitest";
import { parsePeriod } from "@/features/analytics/period";
import { categorySchema, citySchema, moderationSchema } from "@/features/admin/schema";

const id = "6f1c2b9e-1111-4222-8333-444455556666";

describe("analytics period", () => {
  it("accepts the offered periods", () => {
    expect(parsePeriod("7")).toBe(7);
    expect(parsePeriod("90")).toBe(90);
  });
  it("falls back to 30 days for anything else", () => {
    expect(parsePeriod(undefined)).toBe(30);
    expect(parsePeriod("365")).toBe(30);
    expect(parsePeriod(["7"])).toBe(7);
    expect(parsePeriod("abc")).toBe(30);
  });
});

describe("moderation input", () => {
  it("accepts a decision that fits the content", () => {
    expect(moderationSchema.safeParse({ kind: "experience", target: id, decision: "hide" }).success).toBe(
      true,
    );
    expect(moderationSchema.safeParse({ kind: "account", target: id, decision: "suspend" }).success).toBe(
      true,
    );
  });
  it("refuses decisions that don't apply", () => {
    expect(moderationSchema.safeParse({ kind: "account", target: id, decision: "keep" }).success).toBe(false);
    expect(
      moderationSchema.safeParse({ kind: "creator", target: id, decision: "remove_photo" }).success,
    ).toBe(false);
    expect(moderationSchema.safeParse({ kind: "experience", target: "nope", decision: "hide" }).success).toBe(
      false,
    );
  });
  it("limits the note length", () => {
    const long = { kind: "experience", target: id, decision: "hide", note: "x".repeat(501) };
    expect(moderationSchema.safeParse(long).success).toBe(false);
  });
});

describe("categories and cities", () => {
  it("normalises and checks the address", () => {
    const ok = categorySchema.safeParse({
      name: "Florists",
      slug: " Florists ",
      sortOrder: "5",
      isActive: true,
    });
    expect(ok.success && ok.data.slug).toBe("florists");
    expect(
      citySchema.safeParse({ name: "Kochi", state: "Kerala", slug: "ko chi", sortOrder: 0, isActive: true })
        .success,
    ).toBe(false);
  });
  it("needs a whole, non-negative order", () => {
    expect(
      categorySchema.safeParse({ name: "Florists", slug: "florists", sortOrder: "-1", isActive: true })
        .success,
    ).toBe(false);
    expect(
      categorySchema.safeParse({ name: "Florists", slug: "florists", sortOrder: "1.5", isActive: true })
        .success,
    ).toBe(false);
  });
});
