import { describe, expect, it } from "vitest";
import { excerpt } from "@/features/experiences/format";
import { experienceSchema, newExperienceSchema, reportSchema } from "@/features/experiences/schema";

const base = {
  title: "Great shoot",
  body: "They captured every candid moment beautifully.",
  rating: "",
  serviceId: "",
  cityId: "",
};

describe("experience form", () => {
  it("treats empty optional fields as not given", () => {
    const parsed = experienceSchema.parse(base);
    expect(parsed.rating).toBeUndefined();
    expect(parsed.serviceId).toBeUndefined();
  });

  it("requires consent when sharing", () => {
    expect(newExperienceSchema.safeParse(base).success).toBe(false);
    expect(newExperienceSchema.safeParse({ ...base, consent: "on" }).success).toBe(true);
  });

  it("rejects ratings outside 1 to 5 and short bodies", () => {
    expect(experienceSchema.safeParse({ ...base, rating: "6" }).success).toBe(false);
    expect(experienceSchema.safeParse({ ...base, body: "Too short" }).success).toBe(false);
  });
});

describe("report input", () => {
  const id = "6f1c2b8e-4d4a-4b8f-9a51-2f7e0c9d1a33";
  it("accepts known targets and reasons only", () => {
    expect(reportSchema.safeParse({ targetType: "experience", targetId: id, reason: "spam" }).success).toBe(
      true,
    );
    expect(reportSchema.safeParse({ targetType: "profiles", targetId: id, reason: "spam" }).success).toBe(
      false,
    );
    expect(reportSchema.safeParse({ targetType: "creator", targetId: id, reason: "bored" }).success).toBe(
      false,
    );
    expect(reportSchema.safeParse({ targetType: "creator", targetId: "x", reason: "spam" }).success).toBe(
      false,
    );
  });
});

describe("excerpt", () => {
  it("cuts long text at a word", () => {
    const text = "word ".repeat(60).trim();
    const out = excerpt(text, 50);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(51);
    expect(out).not.toMatch(/wor…$/);
  });
  it("keeps short text", () => expect(excerpt("Short")).toBe("Short"));
});
