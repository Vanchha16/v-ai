export const FONTS = {
  kantumruy: { family: "Kantumruy Pro", weights: [400, 700], lineHeight: 1.45 },
  battambang: { family: "Battambang", weights: [400, 700], lineHeight: 1.6 },
  moul: { family: "Moul", weights: [400], lineHeight: 1.75 },
  noto: { family: "Noto Sans Khmer", weights: [400, 700], lineHeight: 1.6 },
} as const;
export type FontId = keyof typeof FONTS;

/** A canvas does not wait for fonts, so load every one before drawing or exporting. */
export function loadPosterFonts(): Promise<unknown> {
  return Promise.all(
    Object.values(FONTS).flatMap((f) =>
      f.weights.map((w) => document.fonts.load(`${w} 40px "${f.family}"`, "កខ្គ Aa1$")),
    ),
  );
}
