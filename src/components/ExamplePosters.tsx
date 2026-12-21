"use client";

import { SAMPLES, SHOP_TYPES, type ShopType } from "@/lib/ad";
import { layoutPoster, measureInBrowser } from "@/lib/layout";
import { TEMPLATES } from "@/templates";
import { useImage, usePosterFonts } from "./hooks";
import { EXAMPLE_WIDTH, ExamplePlaceholders } from "./ExamplePostersLoader";
import Poster from "./Poster";
const view = (shop: ShopType) => ({ src: `/samples/${shop}.svg`, isSample: true, zoom: 1, x: 0.5, y: 0.5 });

function Example({ shop }: { shop: ShopType }) {
  const image = useImage(view(shop).src);
  const template = TEMPLATES.find((x) => x.shopType === shop)!;
  const layout = layoutPoster(template, SAMPLES[shop], "portrait", measureInBrowser);
  return <Poster layout={layout} image={image} view={view(shop)} width={EXAMPLE_WIDTH} />;
}

/** One finished poster per shop type, drawn with the made-up sample shops. */
export default function ExamplePosters() {
  const fonts = usePosterFonts();
  if (fonts !== "ready") return <ExamplePlaceholders />;
  return (
    <>
      {SHOP_TYPES.map((shop) => (
        <div key={shop} className="shrink-0 overflow-hidden rounded-lg shadow-xl" data-testid={`example-${shop}`}>
          <Example shop={shop} />
        </div>
      ))}
    </>
  );
}

