import { describe, expect, it } from "vitest";
import { SAMPLES } from "../src/lib/ad";
import { findInvented } from "../src/lib/ai/guard";
import { captionFacts, captionWithFacts } from "../src/lib/caption";
import { HISTORY_LIMIT, MERGE_MS, record, startHistory, undo } from "../src/lib/history";
import { adjustElement, clampAdjust, layoutPoster, type MeasureFont } from "../src/lib/layout";
import { TEMPLATES } from "../src/templates";

describe("undo", () => {
  it("goes back one change at a time", () => {
    let h = startHistory("a");
    h = record(h, "b", null, 0);
    h = record(h, "c", null, 1);
    expect(h.now).toBe("c");
    h = undo(h);
    expect(h.now).toBe("b");
    h = undo(h);
    expect(h.now).toBe("a");
    expect(undo(h)).toBe(h);
  });

  it("makes fast typing in one field a single step", () => {
    let h = startHistory("");
    for (const [i, v] of ["c", "ca", "caf", "cafe"].entries()) h = record(h, v, "field:name", i * 100);
    expect(h.past).toEqual([""]);
    h = record(h, "cafe!", "field:name", 300 + MERGE_MS + 1);
    expect(h.past).toEqual(["", "cafe"]);
    h = record(h, "x", "field:other", 300 + MERGE_MS + 2);
    expect(h.past).toEqual(["", "cafe", "cafe!"]);
  });

  it("does not record a change that changes nothing, and keeps a limited history", () => {
    const h = startHistory("same");
    expect(record(h, "same", null, 0)).toBe(h);
    let long = startHistory(0);
    for (let i = 1; i <= HISTORY_LIMIT + 10; i++) long = record(long, i, null, i);
    expect(long.past.length).toBe(HISTORY_LIMIT);
  });
});

describe("captions", () => {
  const ad = { ...SAMPLES.food, price: "1.5", originalPrice: "2" };

  it("adds price, promotion and contacts from the form", () => {
    expect(captionFacts(ad, "km")).toBe(
      "💰 តម្លៃ $1.50 (ធម្មតា $2.00)\n🎁 ទិញ 2 កែវ ថែម 1 កែវ\n📞 012 345 678\n✈️ Telegram @phkachhouk\n📍 ទួលគោក ភ្នំពេញ",
    );
    expect(captionWithFacts("  ឆ្ងាញ់ណាស់!  ", ad, "en")).toMatch(/^ឆ្ងាញ់ណាស់!\n\n💰 Price \$1\.50 \(was \$2\.00\)/);
  });

  it("leaves out an old price that is not higher, and empty fields", () => {
    const facts = captionFacts({ ...ad, originalPrice: "1", promotion: "", telegram: "", location: "" }, "en");
    expect(facts).toBe("💰 Price $1.50\n📞 012 345 678");
    expect(captionWithFacts("Hi", { ...ad, price: "", promotion: "", phone: "", telegram: "", location: "" }, "en")).toBe("Hi");
  });

  it("writes riel prices like the poster", () => {
    expect(captionFacts({ ...SAMPLES.cosmetics, promotion: "", phone: "", telegram: "", location: "" }, "km")).toBe("💰 តម្លៃ 38,000៛ (ធម្មតា 48,000៛)");
  });

  it("never adds a number that the invented price check would reject", () => {
    for (const sample of Object.values(SAMPLES))
      for (const lang of ["km", "en"] as const) expect(findInvented(captionFacts(sample, lang), sample)).toEqual([]);
  });
});

describe("moving and resizing parts", () => {
  const measure: MeasureFont = (_font, _weight, size) => (t) => t.length * size * 0.5;
  const template = TEMPLATES[0];
  const stackIndex = template.layout.portrait.findIndex((el) => el.kind === "stack" && el.y > 500);

  it("moves every drawing step of a part together", () => {
    const before = layoutPoster(template, SAMPLES.food, "portrait", measure);
    const after = layoutPoster(template, SAMPLES.food, "portrait", measure, undefined, { [stackIndex]: { dx: 30, dy: -40, s: 1 } });
    const texts = (l: typeof before) => l.ops.filter((o) => o.op === "text" && o.part === stackIndex) as { x: number; y: number }[];
    expect(texts(before).length).toBeGreaterThan(0);
    texts(after).forEach((o, i) => {
      expect(o.x - texts(before)[i].x).toBeCloseTo(30);
      expect(o.y - texts(before)[i].y).toBeCloseTo(-40);
    });
    // The background does not move.
    expect(after.ops.filter((o) => o.part === undefined)).toEqual(before.ops.filter((o) => o.part === undefined));
  });

  it("lists the parts that can be moved", () => {
    const layout = layoutPoster(template, SAMPLES.food, "portrait", measure);
    expect(layout.parts.map((p) => p.label)).toEqual(["businessName", "badge", "headline"]);
    const noDiscount = layoutPoster(template, { ...SAMPLES.food, originalPrice: "" }, "portrait", measure);
    expect(noDiscount.parts.map((p) => p.label)).not.toContain("badge");
  });

  it("resizes around the centre", () => {
    const el = template.layout.portrait[stackIndex];
    const big = adjustElement(el, { dx: 0, dy: 0, s: 1.5 });
    if (el.kind !== "stack" || big.kind !== "stack") throw new Error("expected a stack");
    expect(big.x + big.w / 2).toBeCloseTo(el.x + el.w / 2);
    expect(big.y + big.h / 2).toBeCloseTo(el.y + el.h / 2);
    expect(big.w).toBeCloseTo(el.w * 1.5);
  });

  it("keeps parts on the poster and between half and double size", () => {
    const a = clampAdjust(template, "portrait", stackIndex, { dx: 5000, dy: -5000, s: 9 });
    expect(a.s).toBe(2);
    const el = template.layout.portrait[stackIndex];
    if (el.kind !== "stack") throw new Error("expected a stack");
    expect(el.x + el.w / 2 + a.dx).toBeLessThanOrEqual(1080);
    expect(el.y + el.h / 2 + a.dy).toBeGreaterThanOrEqual(0);
    expect(clampAdjust(template, "portrait", stackIndex, { dx: 0, dy: 0, s: 0.1 }).s).toBe(0.5);
    // The photo and background shapes cannot be moved.
    const photo = template.layout.portrait.findIndex((e) => e.kind === "photo");
    expect(clampAdjust(template, "portrait", photo, { dx: 10, dy: 10, s: 2 })).toEqual({ dx: 0, dy: 0, s: 1 });
  });
});
