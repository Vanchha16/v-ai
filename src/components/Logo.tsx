import { brand } from "@/config/brand";

/** The logo mark: a poster with a spark, in the brand colours. The name next to it comes from brand.ts. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      <rect width="32" height="32" rx="8" fill={brand.colors.primary} />
      <rect x="8" y="7" width="14" height="18" rx="2" fill={brand.colors.paper} transform="rotate(-8 15 16)" />
      <rect x="10.5" y="18" width="8" height="2.4" rx="1.2" fill={brand.colors.primary} transform="rotate(-8 15 16)" />
      <path d="M23 5.5c.5 2.6 1.4 3.5 4 4-2.6.5-3.5 1.4-4 4-.5-2.6-1.4-3.5-4-4 2.6-.5 3.5-1.4 4-4Z" fill={brand.colors.accent} />
    </svg>
  );
}

/** Logo mark and product name, on one line. */
export default function Logo({ size = 32, className = "", nameClass = "" }: { size?: number; className?: string; nameClass?: string }) {
  return (
    <span className={`flex items-center gap-2 whitespace-nowrap font-bold text-brand ${className}`}>
      <LogoMark size={size} />
      <span className={nameClass}>{brand.name}</span>
    </span>
  );
}
