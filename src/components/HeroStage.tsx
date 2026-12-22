"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { SAMPLES, SHOP_TYPES, samplePhotoSrc, type ShopType } from "@/lib/ad";
import { t, type Lang } from "@/lib/i18n";
import { layoutPoster, measureInBrowser } from "@/lib/layout";
import { TEMPLATES } from "@/templates";
import { useBox, useImage, usePosterFonts } from "./hooks";
import Poster from "./Poster";

const STEP_MS = 6000;

function StagePoster({ shop, width }: { shop: ShopType; width: number }) {
  const view = { src: samplePhotoSrc(shop), isSample: true, zoom: 1, x: 0.5, y: 0.5 };
  const image = useImage(view.src);
  const template = TEMPLATES.find((x) => x.shopType === shop)!;
  const layout = layoutPoster(template, SAMPLES[shop], "portrait", measureInBrowser);
  return <Poster layout={layout} image={image} view={view} width={width} />;
}

/**
 * The home page's one moving moment: a big shop photo, and in front of it the poster the app
 * makes from that photo. Every few seconds it moves to the next shop. It stays still when the
 * visitor asks for reduced motion, and stops when they pick a shop or press pause.
 */
export default function HeroStage({ lang }: { lang: Lang }) {
  const fonts = usePosterFonts();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [stillOnly, setStillOnly] = useState(false);
  const [posterRef, posterBox] = useBox();

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStillOnly(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!playing || stillOnly || fonts !== "ready") return;
    const timer = setInterval(() => setActive((i) => (i + 1) % SHOP_TYPES.length), STEP_MS);
    return () => clearInterval(timer);
  }, [playing, stillOnly, fonts]);

  const ready = fonts === "ready" && posterBox.w > 0;

  return (
    <div className="relative h-full min-h-[480px] w-full" data-testid="hero-stage">
      {/* The big photo: shops crossfade, each one drifting slowly closer. */}
      <div className="absolute inset-0 overflow-hidden bg-ink/5">
        {SHOP_TYPES.map((shop, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={shop} src={samplePhotoSrc(shop)} alt="" draggable={false} data-active={i === active}
            className="hero-photo absolute inset-0 size-full object-cover" />
        ))}
      </div>

      <div ref={posterRef} className="absolute bottom-16 left-4 w-[min(62%,300px)] lg:bottom-14 lg:-left-24 lg:w-[300px]">
        <div className="relative aspect-[1080/1350] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.5)]">
          {!ready && <div className="skeleton absolute inset-0" />}
          {ready && SHOP_TYPES.map((shop, i) => (
            <figure key={shop} data-active={i === active} aria-hidden={i !== active} data-testid={`example-${shop}`}
              className="hero-print absolute inset-0 overflow-hidden bg-white">
              <StagePoster shop={shop} width={Math.round(posterBox.w)} />
            </figure>
          ))}
        </div>
      </div>

      <div className="absolute right-0 bottom-0 left-0 flex flex-wrap items-center justify-end gap-1 bg-white/90 px-3 py-2 backdrop-blur-sm lg:left-auto"
        role="group" aria-label={t("shopType", lang)}>
        {SHOP_TYPES.map((shop, i) => (
          <button key={shop} aria-pressed={i === active} onClick={() => { setActive(i); setPlaying(false); }}
            className={`press min-h-10 rounded-md px-3 text-sm font-bold ${i === active ? "bg-ink text-white" : "text-ink/70 hover:text-ink"}`}>
            {t(shop, lang)}
          </button>
        ))}
        {!stillOnly && (
          <button onClick={() => setPlaying(!playing)} aria-label={t(playing ? "pause" : "play", lang)} title={t(playing ? "pause" : "play", lang)}
            className="press flex size-10 items-center justify-center rounded-md text-ink/70 hover:text-ink" data-testid="hero-play">
            {playing ? <Pause aria-hidden size={18} /> : <Play aria-hidden size={18} />}
          </button>
        )}
      </div>
    </div>
  );
}
