import type { AdData } from "../ad";
import { discountPercent, parsePrice } from "../price";

/**
 * Prices, discounts and contacts on a poster come only from the form.
 * This finds any price, percentage, phone number or Telegram/@ contact in AI text
 * that the shop owner did not type. One found item means the AI answer is rejected.
 *
 * What counts:
 * - price: a number with a currency ($, ៛, USD, KHR, ដុល្លារ, រៀល, riel, dollar) or after "តម្លៃ" / "price"
 * - percent: a number with %, ភាគរយ or "percent", or after "បញ្ចុះ" / "discount"
 * - phone: 8 or more digits in a row, spaces, dots and dashes allowed between them
 * - contact: @name or t.me/name
 * Plain small numbers ("ទិញ 2 ថែម 1", "30 ml", "6 ព្រឹក") are not prices and are allowed.
 */
export type InventedKind = "price" | "percent" | "phone" | "contact";
export interface Invented {
  kind: InventedKind;
  text: string;
}

const NUM = String.raw`\d+(?:[.,]\d+)*`;
const CUR_BEFORE = String.raw`(?:US\$|\$|USD|KHR|៛)`;
const CUR_AFTER = String.raw`(?:\$|៛|USD|KHR|ដុល្លារ|រៀល|riels?\b|dollars?\b)`;

const PATTERNS: { kind: Exclude<InventedKind, "phone" | "contact">; re: RegExp }[] = [
  { kind: "price", re: new RegExp(String.raw`${CUR_BEFORE}\s*(${NUM})`, "gi") },
  { kind: "price", re: new RegExp(String.raw`(${NUM})\s*${CUR_AFTER}`, "gi") },
  { kind: "price", re: new RegExp(String.raw`(?:តម្លៃ|price)\s*:?\s*(${NUM})(?!\d|[.,]\d|\s*(?:%|％|ភាគរយ))`, "gi") },
  { kind: "percent", re: new RegExp(String.raw`(${NUM})\s*(?:%|％|ភាគរយ|percent\b)`, "gi") },
  { kind: "percent", re: new RegExp(String.raw`(?:បញ្ចុះតម្លៃ|បញ្ចុះ|discount)\s*:?\s*(${NUM})(?!\d|[.,]\d|\s*(?:${CUR_AFTER}|%|％|ភាគរយ))`, "gi") },
];
const PHONE = new RegExp(String.raw`(?<![\d.,])\+?\d(?:[\s.-]?\d){7,}(?!\d|[.,]\d)`, "g");
const HANDLE = /(?:@|t\.me\/)([A-Za-z0-9_]{3,32})/gi;

/** Khmer digits ០-៩ become 0-9 so both are checked the same way. */
export function toAsciiDigits(text: string): string {
  return text.replace(/[\u17E0-\u17E9]/g, (d) => String(d.charCodeAt(0) - 0x17e0));
}

function toNumber(raw: string): number {
  return Number(raw.replace(/,/g, ""));
}

/** "+855 12 345 678", "012-345-678" and "012345678" are the same phone. */
export function normalizePhone(raw: string): string {
  const digits = toAsciiDigits(raw).replace(/\D/g, "");
  if (digits.startsWith("855")) return `0${digits.slice(3)}`;
  return digits.startsWith("0") ? digits : `0${digits}`;
}

function extract(text: string) {
  const ascii = toAsciiDigits(text);
  const found = { price: [] as [number, string][], percent: [] as [number, string][], phone: [] as [string, string][], contact: [] as [string, string][] };
  for (const { kind, re } of PATTERNS) {
    for (const m of ascii.matchAll(re)) found[kind].push([toNumber(m[1]), m[0].trim()]);
  }
  for (const m of ascii.matchAll(PHONE)) found.phone.push([normalizePhone(m[0]), m[0].trim()]);
  for (const m of ascii.matchAll(HANDLE)) found.contact.push([m[1].toLowerCase(), m[0]]);
  // "តម្លៃ 5000៛" matches two patterns. Count each value once.
  const once = <T,>(list: [T, string][]) => list.filter(([v], i) => list.findIndex(([w]) => w === v) === i);
  return { price: once(found.price), percent: once(found.percent), phone: once(found.phone), contact: once(found.contact) };
}

export type FormFacts = Partial<AdData>;

/** Returns every price, percentage or contact in `aiText` that is not in the form. Empty means safe. */
export function findInvented(aiText: string, form: FormFacts): Invented[] {
  const formText = Object.values(form).filter((v): v is string => typeof v === "string").join("\n");
  const allowed = extract(formText);

  const price = parsePrice(form.price ?? "");
  const original = parsePrice(form.originalPrice ?? "");
  const prices = [...allowed.price.map(([n]) => n), price, original].filter((n): n is number => n !== null);
  const percents = [...allowed.percent.map(([n]) => n), discountPercent(price, original)].filter((n): n is number => n !== null);
  const phones = new Set(allowed.phone.map(([p]) => p));
  if (form.phone && toAsciiDigits(form.phone).replace(/\D/g, "").length >= 6) phones.add(normalizePhone(form.phone));
  const handles = new Set(allowed.contact.map(([h]) => h));
  const telegram = (form.telegram ?? "").trim().replace(/^(?:https?:\/\/)?(?:t\.me\/|@)/i, "").toLowerCase();
  if (telegram) handles.add(telegram);

  const same = (list: number[], n: number) => list.some((x) => Math.abs(x - n) < 1e-9);
  const found = extract(aiText);
  const invented: Invented[] = [
    ...found.price.filter(([n]) => !same(prices, n)).map(([, text]) => ({ kind: "price" as const, text })),
    ...found.percent.filter(([n]) => !same(percents, n)).map(([, text]) => ({ kind: "percent" as const, text })),
    ...found.phone.filter(([p]) => !phones.has(p)).map(([, text]) => ({ kind: "phone" as const, text })),
    ...found.contact.filter(([h]) => !handles.has(h)).map(([, text]) => ({ kind: "contact" as const, text })),
  ];
  return invented;
}

/** All text inside an AI answer, so every field is checked. */
export function allStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (value && typeof value === "object") return Object.values(value).flatMap(allStrings);
  return [];
}
