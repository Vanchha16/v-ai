import { describe, expect, it } from "vitest";
import { findInvented, normalizePhone } from "../src/lib/ai/guard";

const form = {
  price: "1.50",
  originalPrice: "2.00",
  currency: "USD" as const,
  phone: "012 345 678",
  telegram: "@phkachhouk",
  promotion: "ទិញ 2 កែវ ថែម 1 កែវ",
};
const kinds = (text: string, f: Parameters<typeof findInvented>[1] = form) => findInvented(text, f).map((x) => x.kind);

describe("invented price check", () => {
  it("allows the prices the owner typed, in any format", () => {
    expect(kinds("តម្លៃត្រឹមតែ $1.50 ប៉ុណ្ណោះ")).toEqual([]);
    expect(kinds("Now 1.5$, was $2")).toEqual([]);
    expect(kinds("តម្លៃ ១.៥០ ដុល្លារ")).toEqual([]);
    expect(kinds("only 1.50 USD")).toEqual([]);
  });

  it("rejects a price that is not in the form", () => {
    expect(kinds("ត្រឹមតែ $0.99")).toEqual(["price"]);
    expect(kinds("Only 3 dollars today")).toEqual(["price"]);
    expect(kinds("តម្លៃ 5000៛")).toEqual(["price"]);
    expect(kinds("តម្លៃ ៥.០០ ដុល្លារ")).toEqual(["price"]);
    expect(kinds("price: 9")).toEqual(["price"]);
    expect(findInvented("ត្រឹមតែ $0.99", form)[0].text).toBe("$0.99");
  });

  it("checks riel prices and thousands commas", () => {
    const riel = { price: "38000", originalPrice: "48,000", currency: "KHR" as const };
    expect(kinds("ត្រឹមតែ 38,000៛ ពីមុន 48000 រៀល", riel)).toEqual([]);
    expect(kinds("ត្រឹមតែ 35,000៛", riel)).toEqual(["price"]);
    expect(kinds("KHR 40000", riel)).toEqual(["price"]);
  });

  it("allows only the real discount percentage", () => {
    // 1.50 instead of 2.00 is a 25% discount.
    expect(kinds("បញ្ចុះតម្លៃ 25%")).toEqual([]);
    expect(kinds("25 ភាគរយ")).toEqual([]);
    expect(kinds("បញ្ចុះតម្លៃ 50%")).toEqual(["percent"]);
    expect(kinds("Save 30 percent")).toEqual(["percent"]);
    expect(kinds("បញ្ចុះ ៤០")).toEqual(["percent"]);
    expect(kinds("បញ្ចុះតម្លៃ 10%", { price: "8" })).toEqual(["percent"]);
  });

  it("allows a percentage the owner wrote in the promotion", () => {
    expect(kinds("ចុះ 15% ពេញមួយខែ", { promotion: "បញ្ចុះ 15% ពេញមួយខែ" })).toEqual([]);
  });

  it("allows only the owner's phone number", () => {
    expect(kinds("ទូរស័ព្ទ 012 345 678")).toEqual([]);
    expect(kinds("Call 012-345-678 or +855 12 345 678")).toEqual([]);
    expect(kinds("ទូរស័ព្ទ ០១២ ៣៤៥ ៦៧៨")).toEqual([]);
    expect(kinds("Call 098 111 222")).toEqual(["phone"]);
    expect(kinds("Call 098 111 222, or 098111222.")).toEqual(["phone"]);
    expect(kinds("Call 012 345 678", { phone: "" })).toEqual(["phone"]);
  });

  it("allows only the owner's Telegram", () => {
    expect(kinds("Telegram @phkachhouk")).toEqual([]);
    expect(kinds("t.me/PhkaChhouk")).toEqual([]);
    expect(kinds("Message @othershop")).toEqual(["contact"]);
  });

  it("does not flag normal small numbers", () => {
    const ok = [
      "ទិញ 2 កែវ ថែម 1 កែវ",
      "ចំណុះ 30 ml",
      "បើកម៉ោង 6 ព្រឹក ដល់ 8 យប់",
      "ថ្មីឆ្នាំ 2026",
      "ទំហំ S M L XL",
      "ធម្មជាតិសុទ្ធ",
    ];
    for (const text of ok) expect(kinds(text), text).toEqual([]);
  });

  it("treats 100% like any other percentage", () => {
    expect(kinds("100% natural")).toEqual(["percent"]);
  });

  it("rejects everything when the form is empty", () => {
    expect(kinds("$1.50, 25% off, call 012 345 678, @shop", {})).toEqual(["price", "percent", "phone", "contact"]);
  });

  it("writes Cambodian phones the same way", () => {
    expect(normalizePhone("+855 12 345 678")).toBe("012345678");
    expect(normalizePhone("012-345-678")).toBe("012345678");
    expect(normalizePhone("០១២៣៤៥៦៧៨")).toBe("012345678");
  });
});
