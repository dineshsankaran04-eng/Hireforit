import { describe, expect, it } from "vitest";
import { codeSchema, emailSchema } from "@/features/auth/schema";
import { onboardingSchema } from "@/features/onboarding/schema";

describe("sign-in validation", () => {
  it("normalises email addresses", () => {
    const r = emailSchema.safeParse({ email: "  Asha@Example.COM " });
    expect(r.success && r.data.email).toBe("asha@example.com");
  });

  it("rejects invalid emails", () => {
    expect(emailSchema.safeParse({ email: "asha@" }).success).toBe(false);
  });

  it("accepts only 6-digit codes", () => {
    expect(codeSchema.safeParse({ email: "a@b.co", code: "123456" }).success).toBe(true);
    expect(codeSchema.safeParse({ email: "a@b.co", code: "12345" }).success).toBe(false);
    expect(codeSchema.safeParse({ email: "a@b.co", code: "12345a" }).success).toBe(false);
  });
});

describe("onboarding validation", () => {
  it("requires a name and allows an empty city", () => {
    expect(onboardingSchema.safeParse({ fullName: "", cityId: "", interests: [] }).success).toBe(false);
    expect(onboardingSchema.safeParse({ fullName: "Asha", cityId: "", interests: [] }).success).toBe(true);
  });

  it("rejects interests that aren't ids", () => {
    expect(onboardingSchema.safeParse({ fullName: "Asha", interests: ["photography"] }).success).toBe(false);
  });
});
