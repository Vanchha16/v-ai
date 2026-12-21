import type { SizeId } from "@/lib/ad";
import type { Element, StackItem, Template, TextField, TextItem } from "./types";

type Style = Omit<TextItem, "kind" | "field">;
const text = (field: TextField, style: Style): TextItem => ({ kind: "text", field, ...style });
const both = (make: (h: number, story: boolean) => Element[]): Record<SizeId, Element[]> => ({
  portrait: make(1350, false),
  story: make(1920, true),
});

/* ---------- Food and drink ---------- */

const foodDeal: Template = {
  id: "food-deal",
  shopType: "food",
  name: { km: "បញ្ចុះតម្លៃក្តៅៗ", en: "Hot deal" },
  palette: { main: "#BF2C1B", accent: "#FFC52E", paper: "#FFF6E5", ink: "#2B1510", soft: "#F3D9B8" },
  layout: both((h, story) => {
    const top = story ? 1080 : 660;
    return [
      { kind: "photo", x: 0, y: 0, w: 1080, h: top + 110, shape: "rect" },
      { kind: "circle", cx: 540, cy: top + 1800, r: 1800, fill: "main" },
      { kind: "stack", x: 56, y: story ? 150 : 48, w: 700, h: 100, align: "left", valign: "top", gap: 0, items: [
        text("businessName", { font: "kantumruy", weight: 700, color: "ink", max: 36, min: 26, lines: 1, pill: "paper" }),
      ] },
      { kind: "badge", cx: 880, cy: top - (story ? 40 : 20), r: story ? 156 : 140, shape: "burst", fill: "accent", color: "onAccent" },
      { kind: "stack", x: 70, y: top + 132, w: 940, h: h - top - 132 - (story ? 150 : 44), align: "center", valign: "middle", gap: story ? 24 : 10, items: [
        text("headline", { font: "moul", color: "accent", max: story ? 72 : 60, min: 36, lines: 2 }),
        text("productName", { font: "kantumruy", weight: 700, color: "onMain", max: story ? 54 : 46, min: 32, lines: 2 }),
        { kind: "price", color: "onMain", oldColor: "onMain", max: story ? 170 : 136 },
        text("promotion", { font: "kantumruy", weight: 700, color: "onAccent", max: 42, min: 28, lines: 1, pill: "accent" }),
        text("contact", { font: "kantumruy", color: "onMain", max: 34, min: 24, lines: 2 }),
      ] },
    ];
  }),
};

const foodFresh: Template = {
  id: "food-fresh",
  shopType: "food",
  name: { km: "ស្រស់ស្អាត", en: "Fresh and clean" },
  palette: { main: "#1F5B3F", accent: "#EFA93A", paper: "#F7F2E7", ink: "#1E2A22", soft: "#E3DAC4" },
  layout: both((h, story) => {
    const cy = story ? 850 : 620;
    const r = story ? 400 : 305;
    const foot = h - (story ? 560 : 390);
    return [
      { kind: "rect", x: 0, y: 0, w: 1080, h, fill: "paper" },
      { kind: "stack", x: 80, y: story ? 150 : 52, w: 920, h: story ? 260 : 226, align: "center", valign: "middle", gap: 8, items: [
        text("businessName", { font: "kantumruy", weight: 700, color: "main", max: 36, min: 26, lines: 1 }),
        text("headline", { font: "moul", color: "ink", max: 64, min: 36, lines: 2 }),
      ] },
      { kind: "circle", cx: 540, cy, r: r + 26, stroke: "main", strokeWidth: 4 },
      { kind: "photo", x: 540 - r, y: cy - r, w: r * 2, h: r * 2, shape: "circle" },
      { kind: "badge", cx: 540 + r * 0.8, cy: cy - r * 0.68, r: 104, shape: "circle", fill: "accent", color: "onAccent" },
      { kind: "rect", x: 690, y: foot, w: 390, h: h - foot, fill: "main" },
      { kind: "stack", x: 712, y: foot + 20, w: 346, h: h - foot - (story ? 170 : 40), align: "center", valign: "middle", gap: 12, items: [
        { kind: "price", color: "onMain", oldColor: "onMain", max: 124, stacked: true },
        text("promotion", { font: "kantumruy", weight: 700, color: "accent", max: 34, min: 24, lines: 3 }),
      ] },
      { kind: "stack", x: 70, y: foot + 20, w: 580, h: h - foot - (story ? 170 : 40), align: "left", valign: "middle", gap: 8, items: [
        text("productName", { font: "kantumruy", weight: 700, color: "ink", max: 50, min: 32, lines: 2 }),
        text("description", { font: "kantumruy", color: "ink", max: 32, min: 24, lines: 2 }),
        text("details", { font: "kantumruy", color: "main", weight: 700, max: 30, min: 24, lines: 1 }),
        text("contact", { font: "kantumruy", color: "ink", max: 30, min: 24, lines: 2 }),
      ] },
    ];
  }),
};

/* ---------- Clothing ---------- */

const fashionSale: Template = {
  id: "fashion-sale",
  shopType: "clothing",
  name: { km: "លក់បញ្ចុះតម្លៃ", en: "Big sale" },
  palette: { main: "#2340D9", accent: "#E4FF4A", paper: "#F2F3F8", ink: "#12152B", soft: "#C9CFF2" },
  layout: both((h, story) => {
    const split = story ? 1230 : 840;
    return [
      { kind: "rect", x: 0, y: 0, w: 1080, h, fill: "main" },
      { kind: "photo", x: 370, y: 0, w: 710, h: split, shape: "rect" },
      { kind: "stack", x: 40, y: story ? 160 : 56, w: 292, h: split - (story ? 200 : 96), align: "left", valign: "top", gap: 30, items: [
        text("businessName", { font: "kantumruy", weight: 700, color: "onMain", max: 38, min: 26, lines: 3 }),
        text("discount", { font: "kantumruy", weight: 700, color: "accent", max: 132, min: 60, lines: 1 }),
        text("promotion", { font: "kantumruy", weight: 700, color: "onMain", max: 36, min: 24, lines: 5 }),
      ] },
      { kind: "stack", x: 40, y: split + 24, w: 1000, h: h - split - (story ? 190 : 56), align: "left", valign: "middle", gap: 10, items: [
        text("headline", { font: "moul", color: "accent", max: story ? 74 : 60, min: 36, lines: 2 }),
        text("productName", { font: "kantumruy", weight: 700, color: "onMain", max: 46, min: 32, lines: 1 }),
        { kind: "price", color: "onMain", oldColor: "onMain", max: 128 },
        text("contact", { font: "kantumruy", color: "onMain", max: 32, min: 24, lines: 2 }),
      ] },
    ];
  }),
};

const fashionCard: Template = {
  id: "fashion-card",
  shopType: "clothing",
  name: { km: "រូបពេញ", en: "Full photo" },
  palette: { main: "#22252B", accent: "#F2644B", paper: "#FFFFFF", ink: "#22252B", soft: "#EFE8DC" },
  layout: both((h, story) => {
    const cardH = story ? 520 : 430;
    const y = h - cardH - (story ? 190 : 56);
    return [
      { kind: "photo", x: 0, y: 0, w: 1080, h, shape: "rect" },
      { kind: "stack", x: 56, y: story ? 160 : 56, w: 820, h: 90, align: "left", valign: "top", gap: 0, items: [
        text("businessName", { font: "kantumruy", weight: 700, color: "onMain", max: 36, min: 26, lines: 1, pill: "main" }),
      ] },
      { kind: "rect", x: 56, y, w: 968, h: cardH, fill: "paper", radius: 18 },
      { kind: "badge", cx: 906, cy: y + 6, r: 104, shape: "circle", fill: "accent", color: "onAccent" },
      { kind: "stack", x: 104, y: y + 28, w: 690, h: cardH - 56, align: "left", valign: "middle", gap: 6, items: [
        text("headline", { font: "kantumruy", color: "ink", max: 34, min: 24, lines: 1 }),
        text("productName", { font: "kantumruy", weight: 700, color: "ink", max: 58, min: 36, lines: 2 }),
        text("details", { font: "kantumruy", weight: 700, color: "accent", max: 36, min: 24, lines: 1 }),
        { kind: "price", color: "ink", oldColor: "ink", max: 104 },
        text("contact", { font: "kantumruy", color: "ink", max: 30, min: 24, lines: 2 }),
      ] },
    ];
  }),
};

/* ---------- Cosmetics ---------- */

const beautyOffer: Template = {
  id: "beauty-offer",
  shopType: "cosmetics",
  name: { km: "ប្រូម៉ូសិនពិសេស", en: "Special offer" },
  palette: { main: "#8E2745", accent: "#F2B544", paper: "#F9E1DC", ink: "#3A1420", soft: "#F1C6BE" },
  layout: both((h, story) => {
    const top = story ? 460 : 268;
    const ph = story ? 800 : 590;
    const foot = top + ph - 50;
    return [
      { kind: "rect", x: 0, y: 0, w: 1080, h, fill: "paper" },
      { kind: "stack", x: 70, y: story ? 160 : 40, w: 940, h: top - (story ? 190 : 62), align: "center", valign: "middle", gap: 4, items: [
        text("businessName", { font: "kantumruy", weight: 700, color: "main", max: 36, min: 26, lines: 1 }),
        text("headline", { font: "moul", color: "main", max: 60, min: 34, lines: 2 }),
      ] },
      { kind: "rect", x: 0, y: foot, w: 1080, h: h - foot, fill: "main" },
      { kind: "photo", x: 230, y: top, w: 620, h: ph, shape: "arch" },
      { kind: "badge", cx: 850, cy: top + 150, r: 118, shape: "circle", fill: "accent", color: "onAccent" },
      { kind: "stack", x: 70, y: top + ph + 22, w: 940, h: h - top - ph - (story ? 190 : 56), align: "center", valign: "middle", gap: 8, items: [
        text("productName", { font: "kantumruy", weight: 700, color: "onMain", max: 48, min: 32, lines: 2 }),
        { kind: "price", color: "onMain", oldColor: "onMain", max: 124 },
        text("promotion", { font: "kantumruy", weight: 700, color: "onAccent", max: 38, min: 26, lines: 1, pill: "accent" }),
        text("contact", { font: "kantumruy", color: "onMain", max: 32, min: 24, lines: 2 }),
      ] },
    ];
  }),
};

const beautyCalm: Template = {
  id: "beauty-calm",
  shopType: "cosmetics",
  name: { km: "សាមញ្ញ ទន់ភ្លន់", en: "Calm and simple" },
  palette: { main: "#3F5A4B", accent: "#C9774F", paper: "#EEF1EA", ink: "#24302A", soft: "#D5DDD0" },
  layout: both((h, story) => {
    const ph = story ? 1130 : 800;
    return [
      { kind: "rect", x: 0, y: 0, w: 1080, h, fill: "paper" },
      { kind: "photo", x: 420, y: 0, w: 660, h: ph, shape: "rect" },
      { kind: "stack", x: 60, y: story ? 170 : 64, w: 320, h: ph - (story ? 380 : 270), align: "left", valign: "top", gap: 34, items: [
        text("businessName", { font: "kantumruy", weight: 700, color: "main", max: 36, min: 24, lines: 3 }),
        { kind: "rule", color: "main", width: 90 },
        text("headline", { font: "kantumruy", weight: 700, color: "ink", max: 56, min: 36, lines: 6 }),
      ] },
      { kind: "badge", cx: 420, cy: ph - 90, r: 104, shape: "circle", fill: "accent", color: "onAccent" },
      { kind: "stack", x: 60, y: ph + 30, w: 960, h: h - ph - (story ? 200 : 70), align: "left", valign: "middle", gap: 8, items: [
        text("productName", { font: "kantumruy", weight: 700, color: "ink", max: 54, min: 34, lines: 2 }),
        text("description", { font: "kantumruy", color: "ink", max: 34, min: 24, lines: 2 }),
        text("details", { font: "kantumruy", weight: 700, color: "main", max: 32, min: 24, lines: 1 }),
        { kind: "price", color: "main", oldColor: "ink", max: 108 },
        text("contact", { font: "kantumruy", color: "ink", max: 30, min: 24, lines: 2 }),
      ] },
    ];
  }),
};

export const TEMPLATES: Template[] = [foodDeal, foodFresh, fashionSale, fashionCard, beautyOffer, beautyCalm];
export type { Element, StackItem, Template };
