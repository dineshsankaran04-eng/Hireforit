import { describe, expect, it } from "vitest";
import { estimatePlan, planText, resolveOptions, type PlanOption } from "@/features/plans/estimate";

const options: PlanOption[] = [
  { id: "half", kind: "duration", label: "Half day", price_delta_inr: 0, is_default: true },
  { id: "full", kind: "duration", label: "Full day", price_delta_inr: 8000, is_default: false },
  { id: "reel", kind: "addon", label: "Highlight reel", price_delta_inr: 1500, is_default: false },
  { id: "album", kind: "addon", label: "Album", price_delta_inr: 6000, is_default: false },
];

describe("package planner", () => {
  it("uses the default duration when none is picked", () => {
    const { duration, addons } = resolveOptions(options, null, []);
    expect(duration?.id).toBe("half");
    expect(addons).toEqual([]);
  });

  it("adds the duration and chosen add-ons to the package price", () => {
    const { duration, addons } = resolveOptions(options, "full", ["reel", "nope"]);
    expect(estimatePlan(20000, [duration!, ...addons])).toBe(29500);
  });

  it("ignores add-on ids passed as a duration", () => {
    expect(resolveOptions(options, "reel", []).duration?.id).toBe("half");
  });

  it("writes a readable plan", () => {
    const text = planText({
      creatorName: "Ravi",
      serviceName: "Pre-wedding shoot",
      packageName: "Classic",
      packagePrice: 20000,
      options: [
        { kind: "duration", label: "Full day", price: 8000 },
        { kind: "addon", label: "Highlight reel", price: 1500 },
      ],
      eventDate: "2027-02-12",
      cityName: "Chennai",
      notes: "Beach at sunrise",
      total: 29500,
    });
    expect(text).toContain("Package: Classic (₹20,000)");
    expect(text).toContain("Duration: Full day (+₹8,000)");
    expect(text).toContain("Add-ons: Highlight reel (+₹1,500)");
    expect(text).toContain("Event date: 12 Feb 2027");
    expect(text).toContain("Estimated price: ₹29,500 (you confirm the final price)");
  });
});
