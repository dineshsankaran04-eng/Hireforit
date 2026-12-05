import { describe, expect, it } from "vitest";
import { startCreatorSchema } from "@/features/creators/schema";
import { slugify } from "@/features/creators/slug";

describe("slugify", () => {
  it("makes readable profile addresses", () => {
    expect(slugify("Stills of Sigtha!")).toBe("stills-of-sigtha");
    expect(slugify("  Arun & Co. Studio ")).toBe("arun-and-co-studio");
    expect(slugify("Café Mehndi")).toBe("cafe-mehndi");
  });

  it("never ends with a dash after trimming to 40 characters", () => {
    const slug = slugify("a".repeat(39) + " b");
    expect(slug.length).toBeLessThanOrEqual(40);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("startCreatorSchema", () => {
  const city = "4f1c5a52-6b3e-4c39-9a7e-1d3f5b2c8e90";

  it("accepts a valid start", () => {
    expect(
      startCreatorSchema.safeParse({ displayName: "Arun", slug: "arun-photos", cityId: city }).success,
    ).toBe(true);
  });

  it("rejects bad addresses", () => {
    for (const slug of ["ab", "Arun Photos", "arun--photos", "-arun", "arun_photos"]) {
      expect(startCreatorSchema.safeParse({ displayName: "Arun", slug, cityId: city }).success).toBe(false);
    }
  });

  it("requires a city", () => {
    expect(startCreatorSchema.safeParse({ displayName: "Arun", slug: "arun", cityId: "" }).success).toBe(
      false,
    );
  });
});
