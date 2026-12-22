import type { ShopType, SizeId } from "@/lib/ad";
import type { FontId } from "@/lib/fonts";

/** Colour names. Each template gives them real values, so one change recolours all. */
export type ColorToken = "main" | "onMain" | "accent" | "onAccent" | "paper" | "ink" | "soft" | "white";
export type Palette = Record<Exclude<ColorToken, "onMain" | "onAccent" | "white">, string>;

export type TextField =
  | "businessName" | "headline" | "productName" | "description" | "details"
  | "promotion" | "contact" | "location" | "discount";

export interface TextItem {
  kind: "text";
  field: TextField;
  font: FontId;
  weight?: 400 | 700;
  color: ColorToken;
  max: number;
  min: number;
  lines: number;
  /** Coloured box behind the text. */
  pill?: ColorToken;
}
export interface PriceItem {
  kind: "price";
  color: ColorToken;
  oldColor: ColorToken;
  max: number;
  /** Put the old price above the new one instead of beside it. */
  stacked?: boolean;
}
export interface RuleItem { kind: "rule"; color: ColorToken; width: number }
export type StackItem = TextItem | PriceItem | RuleItem;

export type Element =
  | { kind: "rect"; x: number; y: number; w: number; h: number; fill: ColorToken; radius?: number }
  | { kind: "circle"; cx: number; cy: number; r: number; fill?: ColorToken; stroke?: ColorToken; strokeWidth?: number }
  | { kind: "photo"; x: number; y: number; w: number; h: number; shape: "rect" | "arch" | "circle"; radius?: number }
  /** Shows the discount. Hidden when there is no real discount. A "tag" is a flat label 2r wide. */
  | { kind: "badge"; cx: number; cy: number; r: number; shape: "burst" | "circle" | "tag"; fill: ColorToken; color: ColorToken }
  /** Items placed under each other. They shrink together if the box is too small. */
  | { kind: "stack"; x: number; y: number; w: number; h: number; align: "left" | "center"; valign: "top" | "middle" | "bottom"; gap: number; items: StackItem[] };

export interface Template {
  id: string;
  shopType: ShopType;
  name: { km: string; en: string };
  palette: Palette;
  layout: Record<SizeId, Element[]>;
}
