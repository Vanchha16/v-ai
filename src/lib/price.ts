export type Currency = "USD" | "KHR";

/** Accepts "3.5", "14,000" and Khmer digits such as "៣.៥". */
export function parsePrice(input: string): number | null {
  const ascii = input
    .replace(/[\u17E0-\u17E9]/g, (d) => String(d.charCodeAt(0) - 0x17e0))
    .replace(/[$៛,\s]/g, "");
  if (!/^\d+(\.\d+)?$/.test(ascii)) return null;
  const value = Number(ascii);
  return value > 0 ? value : null;
}

export function formatPrice(value: number, currency: Currency, cents = !Number.isInteger(value)): string {
  if (currency === "KHR") return `${Math.round(value).toLocaleString("en-US")}៛`;
  const digits = cents ? 2 : 0;
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** Rounded down, so a poster never shows a bigger discount than the real one. */
export function discountPercent(price: number | null, original: number | null): number | null {
  if (!price || !original || original <= price) return null;
  const percent = Math.floor(((original - price) / original) * 100 + 1e-9);
  return percent >= 1 ? percent : null;
}
