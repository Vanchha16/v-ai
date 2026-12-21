"use client";

import dynamic from "next/dynamic";
import type { AiSetupProblem } from "./AdMaker";

/** The canvas only works in a browser, so skip it on the server. */
const AdMaker = dynamic(() => import("./AdMaker"), {
  ssr: false,
  loading: () => <p className="p-8 text-center">កំពុងផ្ទុក...</p>,
});

export default function AdMakerLoader({ aiProblem }: { aiProblem: AiSetupProblem }) {
  return <AdMaker aiProblem={aiProblem} />;
}
