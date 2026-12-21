import type { Metadata } from "next";
import { brand } from "@/config/brand";
import "./fonts.css";
import "./globals.css";

export const metadata: Metadata = { title: `${brand.name} | ${brand.tagline.en}`, description: brand.tagline.km };

const colors = Object.fromEntries(Object.entries(brand.colors).map(([k, v]) => [`--brand-${k}`, v]));

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="km" style={colors as React.CSSProperties}>
      <body>{children}</body>
    </html>
  );
}
