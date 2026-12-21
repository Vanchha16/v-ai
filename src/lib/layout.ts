import type { Element, Palette, StackItem, Template, TextField, ColorToken } from "@/templates/types";
import { SIZES, type AdData, type SizeId } from "./ad";
import { legible, readableOn } from "./color";
import { FONTS, type FontId } from "./fonts";
import { fitText, type Measure } from "./khmer-text";
import { discountPercent, formatPrice, parsePrice } from "./price";

/** Simple drawing steps. The canvas component only follows these. */
export type Op =
  | { op: "rect"; x: number; y: number; w: number; h: number; fill: string; radius: number }
  | { op: "circle"; cx: number; cy: number; r: number; fill?: string; stroke?: string; strokeWidth?: number }
  | { op: "burst"; cx: number; cy: number; r: number; fill: string }
  | { op: "photo"; x: number; y: number; w: number; h: number; shape: "rect" | "arch" | "circle"; radius: number }
  | { op: "text"; x: number; y: number; h: number; text: string; size: number; font: FontId; weight: number; fill: string }
  | { op: "line"; x1: number; x2: number; y: number; stroke: string; width: number };

export type MeasureFont = (font: FontId, weight: number, size: number) => Measure;

export interface PosterLayout {
  width: number;
  height: number;
  ops: Op[];
  /** Fields that are too long to fit, so the form can warn about them. */
  tooLong: TextField[];
}

/** Numbers in a phone number must stay on one line. */
const nbsp = (s: string) => s.trim().replace(/ +/g, "\u00A0");

function fieldText(field: TextField, ad: AdData, percent: number | null): string {
  switch (field) {
    case "discount":
      return percent ? `-${percent}%` : "";
    case "contact": {
      const phone = ad.phone.trim() && `ទូរស័ព្ទ\u00A0${nbsp(ad.phone)}`;
      const telegram = ad.telegram.trim() && `Telegram\u00A0${nbsp(ad.telegram)}`;
      const first = [phone, telegram].filter(Boolean).join("   ");
      return [first, ad.location.trim()].filter(Boolean).join("\n");
    }
    default:
      return ad[field].trim();
  }
}

interface Block { h: number; draw: (y: number) => Op[]; tooLong?: TextField }

export function layoutPoster(
  template: Template,
  ad: AdData,
  size: SizeId,
  measure: MeasureFont,
  mainColor?: string,
): PosterLayout {
  const palette: Palette = mainColor ? { ...template.palette, main: mainColor } : template.palette;
  const color = (token: ColorToken, on?: ColorToken): string => {
    if (token === "white") return "#FFFFFF";
    if (token === "onMain") return readableOn(palette.main);
    if (token === "onAccent") return readableOn(palette.accent);
    return on ? legible(palette[token], color(on)) : palette[token];
  };

  const price = parsePrice(ad.price);
  const original = parsePrice(ad.originalPrice);
  const percent = discountPercent(price, original);
  const tooLong = new Set<TextField>();
  const ops: Op[] = [];

  /** What the text sits on: used to keep a customer's own colour readable. */
  const backgroundOf = (x: number, y: number): ColorToken => {
    let found: ColorToken = "paper";
    for (const el of template.layout[size]) {
      if (el.kind === "rect" && x >= el.x && x <= el.x + el.w && y >= el.y && y <= el.y + el.h) found = el.fill;
      if (el.kind === "circle" && el.fill && Math.hypot(x - el.cx, y - el.cy) <= el.r) found = el.fill;
    }
    return found;
  };

  const block = (item: StackItem, box: { x: number; w: number; align: string }, on: ColorToken, k: number): Block | null => {
    const left = (w: number) => (box.align === "center" ? box.x + (box.w - w) / 2 : box.x);

    if (item.kind === "rule") {
      return { h: 6, draw: (y) => [{ op: "rect", x: left(item.width), y, w: item.width, h: 6, fill: color(item.color, on), radius: 3 }] };
    }

    if (item.kind === "price") {
      if (!price) return null;
      const shown = percent && original ? [price, original] : [price];
      const cents = shown.some((v) => !Number.isInteger(v)); // both prices look the same: $1.50 and $2.00
      const now = formatPrice(price, ad.currency, cents);
      const old = percent && original ? formatPrice(original, ad.currency, cents) : "";
      const m = (t: string, s: number) => measure("kantumruy", 700, s)(t);
      let s = Math.round(item.max * k);
      const oldScale = 0.42;
      const total = (sz: number) => m(now, sz) + (old && !item.stacked ? sz * 0.22 + m(old, sz * oldScale) : 0);
      while (total(s) > box.w && s > 30) s -= 2;
      const os = Math.round(s * oldScale);
      const nowH = s * 1.12;
      const oldH = old && item.stacked ? os * 1.3 : 0;
      const fill = color(item.color, on);
      const oldFill = color(item.oldColor, on);
      return {
        h: nowH + oldH,
        draw: (y) => {
          const out: Op[] = [];
          const nowW = m(now, s);
          const x = item.stacked ? left(nowW) : left(total(s));
          if (old) {
            const ow = m(old, os);
            const ox = item.stacked ? left(ow) : x + nowW + s * 0.22;
            const oy = item.stacked ? y : y + nowH * 0.5 - os * 0.2;
            out.push({ op: "text", x: ox, y: oy, h: os * 1.3, text: old, size: os, font: "kantumruy", weight: 700, fill: oldFill });
            out.push({ op: "line", x1: ox - 6, x2: ox + ow + 6, y: oy + os * 0.66, stroke: oldFill, width: Math.max(4, os * 0.09) });
          }
          out.push({ op: "text", x, y: y + oldH, h: nowH, text: now, size: s, font: "kantumruy", weight: 700, fill });
          return out;
        },
      };
    }

    const value = fieldText(item.field, ad, percent);
    if (!value) return null;
    const weight = item.weight ?? 400;
    const lh = FONTS[item.font].lineHeight;
    const pad = item.pill ? { x: 30, y: 8 } : { x: 0, y: 0 };
    const fitted = fitText({
      text: value,
      width: box.w - pad.x * 2,
      maxLines: item.lines,
      maxSize: Math.max(item.min, Math.round(item.max * k)),
      minSize: item.min,
      measureAt: (s) => measure(item.font, weight, s),
    });
    const lines = fitted.lines.slice(0, item.lines);
    const lineH = fitted.size * lh;
    const fill = color(item.color, item.pill ?? on);
    return {
      h: lines.length * lineH + pad.y * 2,
      tooLong: fitted.fits ? undefined : item.field,
      draw: (y) => {
        const m = measure(item.font, weight, fitted.size);
        const out: Op[] = [];
        if (item.pill) {
          const w = Math.max(...lines.map(m)) + pad.x * 2;
          const h = lines.length * lineH + pad.y * 2;
          out.push({ op: "rect", x: left(w), y, w, h, fill: color(item.pill), radius: 14 });
        }
        lines.forEach((t, i) => {
          const x = box.align === "center" ? left(m(t)) : box.x + pad.x;
          out.push({ op: "text", x, y: y + pad.y + i * lineH, h: lineH, text: t, size: fitted.size, font: item.font, weight, fill });
        });
        return out;
      },
    };
  };

  for (const el of template.layout[size] as Element[]) {
    if (el.kind === "rect") ops.push({ op: "rect", x: el.x, y: el.y, w: el.w, h: el.h, fill: color(el.fill), radius: el.radius ?? 0 });
    else if (el.kind === "circle") ops.push({ op: "circle", cx: el.cx, cy: el.cy, r: el.r, fill: el.fill && color(el.fill), stroke: el.stroke && color(el.stroke), strokeWidth: el.strokeWidth });
    else if (el.kind === "photo") ops.push({ op: "photo", x: el.x, y: el.y, w: el.w, h: el.h, shape: el.shape, radius: el.radius ?? 0 });
    else if (el.kind === "badge") {
      if (!percent) continue;
      ops.push(el.shape === "burst" ? { op: "burst", cx: el.cx, cy: el.cy, r: el.r, fill: color(el.fill) } : { op: "circle", cx: el.cx, cy: el.cy, r: el.r, fill: color(el.fill) });
      const t = `-${percent}%`;
      const inner = el.shape === "burst" ? 1.45 : 1.55;
      const s = Math.floor((100 * el.r * inner) / measure("kantumruy", 700, 100)(t));
      const w = measure("kantumruy", 700, s)(t);
      ops.push({ op: "text", x: el.cx - w / 2, y: el.cy - s * 0.6, h: s * 1.2, text: t, size: s, font: "kantumruy", weight: 700, fill: color(el.color) });
    } else {
      const on = backgroundOf(el.x + el.w / 2, el.y + el.h / 2);
      let blocks: Block[] = [];
      let total = 0;
      for (let k = 1; k >= 0.4; k -= 0.04) {
        blocks = el.items.map((it) => block(it, el, on, k)).filter((b): b is Block => b !== null);
        total = blocks.reduce((sum, b) => sum + b.h, 0) + el.gap * Math.max(0, blocks.length - 1);
        if (total <= el.h) break;
      }
      for (const b of blocks) if (b.tooLong) tooLong.add(b.tooLong);
      let y = el.valign === "top" ? el.y : el.valign === "bottom" ? el.y + el.h - total : el.y + (el.h - total) / 2;
      for (const b of blocks) {
        ops.push(...b.draw(y));
        y += b.h + el.gap;
      }
    }
  }
  return { width: SIZES[size].w, height: SIZES[size].h, ops, tooLong: [...tooLong] };
}

let context: CanvasRenderingContext2D | null = null;
/** Real text widths from the browser. Call only after loadPosterFonts(). */
export const measureInBrowser: MeasureFont = (font, weight, size) => (t) => {
  context ??= document.createElement("canvas").getContext("2d")!;
  context.font = `${weight} 100px "${FONTS[font].family}"`;
  return (context.measureText(t).width * size) / 100;
};
