function channel(v: number) {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** Dark or white text, whichever is easier to read on this colour. */
export function readableOn(background: string, dark = "#1A1A1A") {
  return contrast(background, "#FFFFFF") >= contrast(background, dark) ? "#FFFFFF" : dark;
}
/** The first colour that can be read on the background, else dark or white. */
export function legible(color: string, background: string) {
  return contrast(color, background) >= 3 ? color : readableOn(background);
}
