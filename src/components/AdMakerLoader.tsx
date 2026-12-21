"use client";

import dynamic from "next/dynamic";
import type { ShopType } from "@/lib/ad";
import type { Lang } from "@/lib/i18n";
import type { AiSetupProblem } from "./AdMaker";

/** The canvas only works in a browser, so skip it on the server. */
const AdMaker = dynamic(() => import("./AdMaker"), {
  ssr: false,
  loading: () => <p className="p-8 text-center">កំពុងផ្ទុក...</p>,
});

export default function AdMakerLoader(props: { aiProblem: AiSetupProblem; shop: ShopType; lang: Lang }) {
  return <AdMaker {...props} />;
}
