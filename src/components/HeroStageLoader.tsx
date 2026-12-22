"use client";

import dynamic from "next/dynamic";
import type { Lang } from "@/lib/i18n";

/** Grey shapes in the same places as the photo and poster, so the page does not jump while it loads. */
export function HeroSkeleton() {
  return (
    <div className="relative h-full min-h-[480px] w-full" aria-hidden data-testid="hero-skeleton">
      <div className="skeleton absolute inset-0" />
      <div className="absolute bottom-16 left-4 aspect-[1080/1350] w-[min(62%,300px)] bg-white/70 lg:bottom-14 lg:-left-24 lg:w-[300px]" />
    </div>
  );
}

/** The canvas only works in a browser, so skip it on the server. */
const HeroStage = dynamic(() => import("./HeroStage"), { ssr: false, loading: () => <HeroSkeleton /> });

export default function HeroStageLoader({ lang }: { lang: Lang }) {
  return <HeroStage lang={lang} />;
}
