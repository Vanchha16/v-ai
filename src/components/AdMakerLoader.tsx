"use client";

import dynamic from "next/dynamic";
import type { ShopType } from "@/lib/ad";
import type { Lang } from "@/lib/i18n";
import type { AiSetupProblem } from "./AdMaker";

/** The canvas only works in a browser, so skip it on the server. */
const AdMaker = dynamic(() => import("./AdMaker"), {
  ssr: false,
  loading: () => <AdMakerSkeleton />,
});

/** Grey shapes in the ad maker's layout, so the page does not jump when it appears. */
function AdMakerSkeleton() {
  return (
    <div className="flex h-dvh flex-col lg:grid lg:grid-cols-[360px_1fr_340px] lg:grid-rows-[auto_1fr]" aria-busy data-testid="maker-skeleton">
      <div className="flex items-center justify-between border-b border-ink/15 bg-white px-4 py-3 lg:col-span-3">
        <div className="skeleton h-8 w-44 rounded-lg" />
        <div className="skeleton h-8 w-24 rounded-lg" />
      </div>
      <div className="flex h-[38dvh] items-center justify-center bg-ink/10 p-3 lg:order-2 lg:h-auto lg:p-8">
        <div className="skeleton h-full max-h-[80vh] rounded" style={{ aspectRatio: "1080 / 1350" }} />
      </div>
      <div className="space-y-4 p-4 lg:order-1 lg:border-r lg:border-ink/15 lg:bg-white lg:p-5">
        <div className="skeleton h-5 w-24 rounded" />
        <div className="grid grid-cols-3 gap-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-14 rounded-lg" />)}</div>
        <div className="skeleton h-14 rounded-lg" />
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-12 rounded-lg" />)}
      </div>
      <div className="hidden space-y-4 border-l border-ink/15 bg-white p-5 lg:order-3 lg:block">
        <div className="skeleton h-5 w-20 rounded" />
        <div className="grid grid-cols-2 gap-2">{[0, 1].map((i) => <div key={i} className="skeleton h-12 rounded-lg" />)}</div>
        <div className="grid grid-cols-3 gap-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton aspect-[4/5] rounded-lg" />)}</div>
      </div>
    </div>
  );
}

export default function AdMakerLoader(props: { aiProblem: AiSetupProblem; aiDetails: boolean; shop: ShopType; lang: Lang }) {
  return <AdMaker {...props} />;
}
