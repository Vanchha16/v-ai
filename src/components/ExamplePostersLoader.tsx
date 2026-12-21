"use client";

import dynamic from "next/dynamic";
import { SHOP_TYPES } from "@/lib/ad";

export const EXAMPLE_WIDTH = 216;

/** Same size boxes while the posters load, so the page does not jump. */
export function ExamplePlaceholders() {
  return (
    <>
      {SHOP_TYPES.map((shop) => (
        <div key={shop} className="shrink-0 rounded-lg bg-ink/10" style={{ width: EXAMPLE_WIDTH, aspectRatio: "1080 / 1350" }} />
      ))}
    </>
  );
}

/** The canvas only works in a browser, so skip it on the server. */
const ExamplePosters = dynamic(() => import("./ExamplePosters"), { ssr: false, loading: () => <ExamplePlaceholders /> });

export default function ExamplePostersLoader() {
  return <ExamplePosters />;
}
