import type { AdData } from "./ad";
import type { Lang } from "./i18n";
import { discountPercent, formatPrice, parsePrice } from "./price";

const LABELS = {
  km: { price: "តម្លៃ", was: "ធម្មតា" },
  en: { price: "Price", was: "was" },
};

/**
 * The price, promotion and contacts under a caption. They come only from the form, never from the AI.
 * Uses the same price format as the poster.
 */
export function captionFacts(ad: AdData, lang: Lang): string {
  const price = parsePrice(ad.price);
  const original = parsePrice(ad.originalPrice);
  const hasOld = Boolean(price && original && discountPercent(price, original));
  const cents = [price, hasOld ? original : null].some((v) => v !== null && !Number.isInteger(v));
  const lines: string[] = [];
  if (price) {
    const old = hasOld && original ? ` (${LABELS[lang].was} ${formatPrice(original, ad.currency, cents)})` : "";
    lines.push(`💰 ${LABELS[lang].price} ${formatPrice(price, ad.currency, cents)}${old}`);
  }
  if (ad.promotion.trim()) lines.push(`🎁 ${ad.promotion.trim()}`);
  if (ad.phone.trim()) lines.push(`📞 ${ad.phone.trim()}`);
  if (ad.telegram.trim()) lines.push(`✈️ Telegram ${ad.telegram.trim()}`);
  if (ad.location.trim()) lines.push(`📍 ${ad.location.trim()}`);
  return lines.join("\n");
}

export function captionWithFacts(caption: string, ad: AdData, lang: Lang): string {
  const facts = captionFacts(ad, lang);
  return facts ? `${caption.trim()}\n\n${facts}` : caption.trim();
}
