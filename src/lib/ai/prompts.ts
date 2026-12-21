import type { ShopType } from "../ad";
import type { AdForm, AnalyzeRequest, GenerateRequest } from "./schemas";

const SHOP: Record<ShopType, string> = {
  food: "a food and drink shop",
  clothing: "a clothing shop",
  cosmetics: "a cosmetics and skin care shop",
};

const LANGUAGE = {
  km: "Write every text in natural, everyday Khmer (ភាសាខ្មែរ) that Cambodian shoppers use. English brand names may stay in English.",
  en: "Write every text in simple English.",
};

/** The rules that keep the AI from writing facts the shop owner did not give. */
const NO_FACTS = [
  "STRICT RULES:",
  "- Never write a price, an amount of money, a currency, a discount, a percentage, a phone number, a Telegram or social username, or a link. The app adds these from the owner's form.",
  "- Never promise anything the owner did not write: no free gifts, free delivery, opening hours, guarantees, health or medical claims.",
  "- Do not invent ingredients, materials or sizes you cannot see or were not told.",
  "- Answer with JSON only, in the exact shape you are given.",
].join("\n");

function describeForm(form: Partial<AdForm>): string {
  const lines: [string, string | undefined][] = [
    ["Shop name", form.businessName],
    ["Product name", form.productName],
    ["Description", form.description],
    ["Details", form.details],
    ["Promotion written by the owner", form.promotion],
    ["Location", form.location],
  ];
  return lines.filter(([, v]) => v?.trim()).map(([k, v]) => `${k}: ${v}`).join("\n") || "(nothing yet)";
}

export function analyzeSystem(input: AnalyzeRequest): string {
  return [
    `You help ${SHOP[input.shopType]} in Cambodia make a social media ad poster from one product photo.`,
    LANGUAGE[input.lang],
    "Look at the photo and answer:",
    "- isProduct: true if the photo shows a product this shop could sell, false otherwise.",
    "- productName: a short name for the product you see (max 6 words).",
    "- description: one short, attractive sentence about what you can see (max 15 words).",
    "- details: one short line of useful facts you can see, such as colour or type. Empty string if none.",
    "- headlines: exactly 3 different short poster headlines (max 8 words each).",
    NO_FACTS,
  ].join("\n");
}

export function analyzeParts(input: AnalyzeRequest) {
  return [
    { inlineData: { mimeType: input.image.mimeType, data: input.image.data } },
    { text: `What the owner has typed so far:\n${describeForm(input.form ?? {})}` },
  ];
}

export function generateSystem(input: GenerateRequest): string {
  return [
    `You write ads for ${SHOP[input.form.shopType]} in Cambodia.`,
    LANGUAGE[input.lang],
    "Using only the owner's information, answer:",
    "- headlines: exactly 3 different short poster headlines (max 8 words each).",
    "- description: one short, attractive sentence for the poster (max 15 words).",
    "- captions: exactly 3 different Facebook or TikTok captions (2 to 4 short sentences each, up to 3 fitting emoji, 2 to 4 hashtags). Each caption has a different style: friendly, exciting, simple.",
    NO_FACTS,
  ].join("\n");
}

export function generateParts(input: GenerateRequest) {
  return [{ text: `The owner's information:\n${describeForm(input.form)}` }];
}
