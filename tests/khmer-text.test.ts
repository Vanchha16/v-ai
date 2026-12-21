import { describe, expect, it } from "vitest";
import { HARD_STRINGS } from "../src/lib/khmer-samples";
import { clusters, fitText, unbreakablePieces, wrapText } from "../src/lib/khmer-text";

const measure = (t: string) => clusters(t).length * 10;
const noSpaces = (s: string) => s.replace(/\s/g, "");

describe("Khmer line breaking", () => {
  it("never loses or changes a letter", () => {
    for (const text of HARD_STRINGS)
      for (const width of [30, 60, 100, 200]) expect(noSpaces(wrapText(text, width, measure).join(""))).toBe(noSpaces(text));
  });
  it("never starts a line with a vowel sign, subscript or closing mark", () => {
    for (const text of HARD_STRINGS)
      for (const width of [20, 50, 90, 140])
        for (const line of wrapText(text, width, measure)) {
          expect(line).not.toMatch(/^[\u17B4-\u17D3]/);
          expect(line).not.toMatch(/\u17D2$/);
        }
    for (const width of [50, 90, 140]) expect(wrapText("ក្មេងៗ ទិញ 14,000៛។", width, measure).every((l) => !/^[ៗ៛។]/.test(l))).toBe(true);
  });
  it("keeps every line inside the width", () => {
    for (const text of HARD_STRINGS) for (const line of wrapText(text, 90, measure)) expect(measure(line)).toBeLessThanOrEqual(90);
  });
  it("keeps prices, phone numbers and names in one piece", () => {
    const has = (text: string, piece: string) => expect(unbreakablePieces(text).some((p) => p.includes(piece))).toBe(true);
    has("តម្លៃ $1.50 ប៉ុណ្ណោះ", "$1.50");
    has("តម្លៃ 14,000៛ ប៉ុណ្ណោះ", "14,000៛");
    has("ទូរស័ព្ទ\u00A0012\u00A0345\u00A0678", "012\u00A0345\u00A0678");
    has("Telegram\u00A0@my_shop.kh", "@my_shop.kh");
  });
  it("makes long text smaller and reports text that cannot fit", () => {
    const opts = { width: 200, maxSize: 40, minSize: 20, measureAt: (s: number) => (t: string) => clusters(t).length * s * 0.6 };
    const ok = fitText({ ...opts, text: HARD_STRINGS[0], maxLines: 2 });
    expect(ok.fits).toBe(true);
    expect(ok.size).toBeLessThan(40);
    expect(fitText({ ...opts, text: HARD_STRINGS[0].repeat(8), maxLines: 2 }).fits).toBe(false);
  });
});
