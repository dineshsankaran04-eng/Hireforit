import { describe, expect, it } from "vitest";
import { formatInr, fromPrice, startingFrom } from "@/lib/format/price";

describe("price formatting", () => {
  it("uses Indian digit grouping", () => {
    expect(formatInr(125000)).toBe("₹1,25,000");
    expect(formatInr(2500)).toBe("₹2,500");
  });

  it("follows the 'Starting from ₹X' product rule", () => {
    expect(startingFrom(2500)).toBe("Starting from ₹2,500");
    expect(fromPrice(3500)).toBe("From ₹3,500");
  });

  it("rounds to whole rupees", () => {
    expect(formatInr(999.6)).toBe("₹1,000");
  });

  it("rejects negative or invalid amounts", () => {
    expect(() => formatInr(-1)).toThrow(RangeError);
    expect(() => formatInr(Number.NaN)).toThrow(RangeError);
  });
});
