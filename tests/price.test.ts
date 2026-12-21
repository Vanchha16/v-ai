import { describe, expect, it } from "vitest";
import { discountPercent, formatPrice, parsePrice } from "../src/lib/price";

describe("prices", () => {
  it("reads normal and Khmer digits", () => {
    expect(parsePrice("3.50")).toBe(3.5);
    expect(parsePrice("14,000៛")).toBe(14000);
    expect(parsePrice("៣.៥")).toBe(3.5);
    for (const bad of ["", "abc", "0", "-5", "1.2.3"]) expect(parsePrice(bad)).toBeNull();
  });
  it("writes both currencies", () => {
    expect(formatPrice(3.5, "USD")).toBe("$3.50");
    expect(formatPrice(8, "USD")).toBe("$8");
    expect(formatPrice(14000, "KHR")).toBe("14,000៛");
  });
  it("never shows a discount that is not real", () => {
    expect(discountPercent(8, 12)).toBe(33);
    expect(discountPercent(1.5, 2)).toBe(25);
    expect(discountPercent(9, 10)).toBe(10);
    expect(discountPercent(12, 8)).toBeNull();
    expect(discountPercent(8, 8)).toBeNull();
    expect(discountPercent(8, null)).toBeNull();
  });
});
