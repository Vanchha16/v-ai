import { z } from "zod";
import { FIELD_MAX, SHOP_TYPES } from "../ad";

const text = (max: number) => z.string().trim().max(max);
const field = (max: number) => text(max).default("");

/** What the form sends. Every field has a size limit, so nobody can send a huge text. */
export const adFormSchema = z.object({
  shopType: z.enum(SHOP_TYPES),
  businessName: field(FIELD_MAX.businessName),
  headline: field(FIELD_MAX.headline),
  productName: field(FIELD_MAX.productName),
  description: field(FIELD_MAX.description),
  details: field(FIELD_MAX.details),
  price: field(FIELD_MAX.price),
  originalPrice: field(FIELD_MAX.originalPrice),
  currency: z.enum(["USD", "KHR"]).default("USD"),
  promotion: field(FIELD_MAX.promotion),
  phone: field(FIELD_MAX.phone),
  telegram: field(FIELD_MAX.telegram),
  location: field(FIELD_MAX.location),
});
export type AdForm = z.infer<typeof adFormSchema>;

const lang = z.enum(["km", "en"]).default("km");

/** About 4 MB of photo. The app makes photos smaller before sending them. */
export const MAX_IMAGE_BASE64 = 5_600_000;

export const analyzeRequestSchema = z.object({
  lang,
  shopType: z.enum(SHOP_TYPES),
  image: z.object({
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
    data: z.string().min(100).max(MAX_IMAGE_BASE64).regex(/^[A-Za-z0-9+/]+={0,2}$/, "not base64"),
  }),
  /** Whatever the owner has typed so far. Used to allow their own numbers. */
  form: adFormSchema.partial().optional(),
});
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;

export const generateRequestSchema = z.object({
  lang,
  form: adFormSchema.extend({ productName: text(FIELD_MAX.productName).min(1) }),
});
export type GenerateRequest = z.infer<typeof generateRequestSchema>;

/** What Gemini must answer for /api/analyze. */
export const analyzeResultSchema = z.object({
  isProduct: z.boolean(),
  productName: text(60),
  description: text(160),
  details: text(100),
  headlines: z.array(text(80).min(1)).length(3),
});
export type AnalyzeResult = z.infer<typeof analyzeResultSchema>;

/** What Gemini must answer for /api/generate. */
export const generateResultSchema = z.object({
  headlines: z.array(text(80).min(1)).length(3),
  description: text(160).min(1),
  captions: z.array(text(1000).min(1)).length(3),
});
export type GenerateResult = z.infer<typeof generateResultSchema>;

/** The same shapes, written the way Gemini's responseSchema wants them. */
const S = { type: "STRING" } as const;
const three = { type: "ARRAY", items: S, minItems: 3, maxItems: 3 } as const;
export const analyzeGeminiSchema = {
  type: "OBJECT",
  properties: { isProduct: { type: "BOOLEAN" }, productName: S, description: S, details: S, headlines: three },
  required: ["isProduct", "productName", "description", "details", "headlines"],
};
export const generateGeminiSchema = {
  type: "OBJECT",
  properties: { headlines: three, description: S, captions: three },
  required: ["headlines", "description", "captions"],
};
