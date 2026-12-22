import type { SizeId } from "@/lib/ad";
import type { Element, Palette, StackItem, Template, TextField, TextItem } from "./types";

type Style = Omit<TextItem, "kind" | "field">;
const text = (field: TextField, style: Style): TextItem => ({ kind: "text", field, ...style });
const both = (make: (h: number, story: boolean) => Element[]): Record<SizeId, Element[]> => ({
  portrait: make(1350, false),
  story: make(1920, true),
});

/*
 * Style: photo first, calm. The product photo does the selling; text sits on a plain
 * white strip in black, and a small flat red tag shows the discount.
 * Story sizes keep clear of the app buttons at the top (150) and bottom (190).
 */
const TOP = (story: boolean) => (story ? 150 : 48);
const BOTTOM = (story: boolean) => (story ? 190 : 44);

/** Photo on top, white price strip below. Price in its own column on the right. */
const strip = (h: number, story: boolean): Element[] => {
  const ph = story ? 1250 : 860;
  const y = ph + 36;
  const boxH = h - y - BOTTOM(story);
  return [
    { kind: "rect", x: 0, y: 0, w: 1080, h, fill: "paper" },
    { kind: "photo", x: 0, y: 0, w: 1080, h: ph, shape: "rect" },
    { kind: "badge", cx: 56 + 100, cy: TOP(story) + 44, r: 100, shape: "tag", fill: "accent", color: "onAccent" },
    { kind: "stack", x: 60, y, w: 620, h: boxH, align: "left", valign: "middle", gap: 6, items: [
      text("businessName", { font: "kantumruy", weight: 700, color: "main", max: 30, min: 22, lines: 1 }),
      text("productName", { font: "kantumruy", weight: 700, color: "ink", max: 60, min: 34, lines: 2 }),
      text("headline", { font: "kantumruy", color: "ink", max: 32, min: 22, lines: 2 }),
      text("details", { font: "kantumruy", color: "ink", max: 28, min: 22, lines: 1 }),
      text("contact", { font: "kantumruy", color: "ink", max: 26, min: 22, lines: 2 }),
    ] },
    { kind: "stack", x: 710, y, w: 320, h: boxH, align: "center", valign: "middle", gap: 10, items: [
      { kind: "price", color: "ink", oldColor: "soft", max: 116, stacked: true },
      text("promotion", { font: "kantumruy", weight: 700, color: "accent", max: 30, min: 22, lines: 3 }),
    ] },
  ];
};

/** Like a printed photo: white border, text centred underneath. */
const gallery = (h: number, story: boolean): Element[] => {
  const top = TOP(story);
  const ph = story ? 1080 : 760;
  const y = top + ph + 30;
  return [
    { kind: "rect", x: 0, y: 0, w: 1080, h, fill: "paper" },
    { kind: "photo", x: 56, y: top, w: 968, h: ph, shape: "rect" },
    { kind: "badge", cx: 1024 - 24 - 96, cy: top + 24 + 40, r: 96, shape: "tag", fill: "accent", color: "onAccent" },
    { kind: "stack", x: 70, y, w: 940, h: h - y - BOTTOM(story), align: "center", valign: "middle", gap: 6, items: [
      text("businessName", { font: "kantumruy", weight: 700, color: "main", max: 28, min: 22, lines: 1 }),
      text("productName", { font: "kantumruy", weight: 700, color: "ink", max: 58, min: 34, lines: 2 }),
      text("headline", { font: "kantumruy", color: "ink", max: 32, min: 22, lines: 1 }),
      { kind: "price", color: "ink", oldColor: "soft", max: 104 },
      text("promotion", { font: "kantumruy", weight: 700, color: "accent", max: 30, min: 22, lines: 1 }),
      text("contact", { font: "kantumruy", color: "ink", max: 26, min: 22, lines: 2 }),
    ] },
  ];
};

/** The photo fills the poster; a flat white card holds the words. */
const card = (h: number, story: boolean): Element[] => {
  const cardH = story ? 540 : 440;
  const y = h - cardH - BOTTOM(story);
  return [
    { kind: "photo", x: 0, y: 0, w: 1080, h, shape: "rect" },
    { kind: "stack", x: 56, y: TOP(story), w: 820, h: 80, align: "left", valign: "top", gap: 0, items: [
      text("businessName", { font: "kantumruy", weight: 700, color: "ink", max: 32, min: 22, lines: 1, pill: "paper" }),
    ] },
    { kind: "rect", x: 56, y, w: 968, h: cardH, fill: "paper" },
    { kind: "badge", cx: 56 + 100, cy: y, r: 100, shape: "tag", fill: "accent", color: "onAccent" },
    { kind: "stack", x: 100, y: y + 50, w: 880, h: cardH - 80, align: "left", valign: "middle", gap: 6, items: [
      text("productName", { font: "kantumruy", weight: 700, color: "ink", max: 58, min: 34, lines: 2 }),
      text("headline", { font: "kantumruy", color: "ink", max: 32, min: 22, lines: 1 }),
      text("details", { font: "kantumruy", weight: 700, color: "main", max: 30, min: 22, lines: 1 }),
      { kind: "price", color: "ink", oldColor: "soft", max: 100 },
      text("promotion", { font: "kantumruy", weight: 700, color: "accent", max: 28, min: 22, lines: 1 }),
      text("contact", { font: "kantumruy", color: "ink", max: 26, min: 22, lines: 2 }),
    ] },
  ];
};

/** Tall photo on the left, a white column of text on the right. */
const side = (h: number, story: boolean): Element[] => {
  const pw = 640;
  const x = pw + 44;
  const w = 1080 - x - 44;
  const top = TOP(story);
  const mid = story ? 760 : 520;
  return [
    { kind: "rect", x: 0, y: 0, w: 1080, h, fill: "paper" },
    { kind: "photo", x: 0, y: 0, w: pw, h, shape: "rect" },
    { kind: "badge", cx: 48 + 96, cy: h - BOTTOM(story) - 50, r: 96, shape: "tag", fill: "accent", color: "onAccent" },
    { kind: "stack", x, y: top, w, h: mid - top, align: "left", valign: "top", gap: 18, items: [
      text("businessName", { font: "kantumruy", weight: 700, color: "main", max: 28, min: 22, lines: 2 }),
      { kind: "rule", color: "ink", width: 64 },
      text("productName", { font: "kantumruy", weight: 700, color: "ink", max: 54, min: 32, lines: 4 }),
      text("headline", { font: "kantumruy", color: "ink", max: 30, min: 22, lines: 3 }),
    ] },
    { kind: "stack", x, y: mid + 20, w, h: h - mid - 20 - BOTTOM(story), align: "left", valign: "bottom", gap: 12, items: [
      text("details", { font: "kantumruy", weight: 700, color: "main", max: 28, min: 22, lines: 2 }),
      { kind: "price", color: "ink", oldColor: "soft", max: 104, stacked: true },
      text("promotion", { font: "kantumruy", weight: 700, color: "accent", max: 28, min: 22, lines: 3 }),
      text("contact", { font: "kantumruy", color: "ink", max: 24, min: 20, lines: 4 }),
    ] },
  ];
};

/** White paper, near-black text, grey old price; main is the small shop-name colour; accent is the tag. */
const calm = (main: string, accent: string, paper = "#FFFFFF"): Palette => ({ main, accent, paper, ink: "#1C1C1A", soft: "#8C8C88" });

export const TEMPLATES: Template[] = [
  { id: "food-deal", shopType: "food", name: { km: "រូបថត និងតម្លៃ", en: "Photo and price" }, palette: calm("#8A4B22", "#D7261E"), layout: both(strip) },
  { id: "food-fresh", shopType: "food", name: { km: "ដូចរូបថតបោះពុម្ព", en: "Printed photo" }, palette: calm("#3E6B48", "#D7261E", "#F6F5F1"), layout: both(gallery) },
  { id: "fashion-card", shopType: "clothing", name: { km: "រូបពេញ", en: "Full photo" }, palette: calm("#1C1C1A", "#D7261E"), layout: both(card) },
  { id: "fashion-sale", shopType: "clothing", name: { km: "រូប និងជួរអក្សរ", en: "Photo and column" }, palette: calm("#2A4F9E", "#D7261E"), layout: both(side) },
  { id: "beauty-calm", shopType: "cosmetics", name: { km: "ដូចរូបថតបោះពុម្ព", en: "Printed photo" }, palette: calm("#5E6E5B", "#B23A48", "#F4F4F1"), layout: both(gallery) },
  { id: "beauty-offer", shopType: "cosmetics", name: { km: "រូបថត និងតម្លៃ", en: "Photo and price" }, palette: calm("#9A4A5C", "#B23A48"), layout: both(strip) },
];
export type { Element, StackItem, Template };
