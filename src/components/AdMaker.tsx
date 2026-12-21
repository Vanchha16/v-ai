"use client";

import type Konva from "konva";
import { Download, ImagePlus } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { brand } from "@/config/brand";
import { SAMPLES, SHOP_TYPES, SIZES, type AdData, type PhotoView, type ShopType, type SizeId } from "@/lib/ad";
import { AI_ERRORS } from "@/lib/ai/errors";
import { t, type Lang, type TextKey } from "@/lib/i18n";
import { layoutPoster, measureInBrowser } from "@/lib/layout";
import { readPhoto } from "@/lib/photo";
import { discountPercent, parsePrice } from "@/lib/price";
import { TEMPLATES } from "@/templates";
import { useBox, useImage, usePosterFonts } from "./hooks";
import Poster, { exportPng } from "./Poster";

const samplePhoto = (shop: ShopType): PhotoView => ({ src: `/samples/${shop}.svg`, isSample: true, zoom: 1, x: 0.5, y: 0.5 });
const COLORS = ["#BF2C1B", "#D9541E", "#1F5B3F", "#0E6E7C", "#2340D9", "#5B2A86", "#8E2745", "#22252B"];
const inputClass = "mt-1 block min-h-11 w-full rounded-lg border border-ink/25 bg-white px-3 py-2 text-base";

type Field = Exclude<keyof AdData, "shopType" | "currency">;
/** Set by the server when the Gemini key or access code is missing. */
export type AiSetupProblem = "no_key" | "no_access_setup" | null;

export default function AdMaker({ aiProblem = null }: { aiProblem?: AiSetupProblem }) {
  const fonts = usePosterFonts();
  const [lang, setLang] = useState<Lang>("km");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [ad, setAd] = useState<AdData>(SAMPLES.food);
  const [isSampleText, setIsSampleText] = useState(true);
  const [photo, setPhoto] = useState<PhotoView>(samplePhoto("food"));
  const [photoError, setPhotoError] = useState<TextKey | null>(null);
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id);
  const [size, setSize] = useState<SizeId>("portrait");
  const [mainColor, setMainColor] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [exportError, setExportError] = useState(false);
  const [showProblems, setShowProblems] = useState(false);
  const stage = useRef<Konva.Stage>(null);
  const [boxRef, box] = useBox();
  const image = useImage(photo.src);
  const slow = useDeferredValue({ ad, photo, mainColor, size });
  const say = (key: TextKey) => t(key, lang);

  const template = TEMPLATES.find((x) => x.id === templateId)!;
  const layout = useMemo(
    () => (fonts === "ready" ? layoutPoster(template, ad, size, measureInBrowser, mainColor) : null),
    [fonts, template, ad, size, mainColor],
  );
  const templates = useMemo(
    () => [...TEMPLATES].sort((a, b) => Number(b.shopType === ad.shopType) - Number(a.shopType === ad.shopType)),
    [ad.shopType],
  );

  const price = parsePrice(ad.price);
  const problems: Partial<Record<Field | "photo", TextKey>> = {};
  if (photo.isSample) problems.photo = "needPhoto";
  if (!ad.productName.trim()) problems.productName = "needName";
  if (!price) problems.price = "needPrice";
  if (ad.originalPrice.trim() && price && !discountPercent(price, parsePrice(ad.originalPrice))) problems.originalPrice = "badOldPrice";
  if (!ad.phone.trim() && !ad.telegram.trim()) problems.phone = "needContact";
  const firstProblem = Object.values(problems)[0];

  function chooseShop(shopType: ShopType) {
    setAd(isSampleText ? SAMPLES[shopType] : { ...ad, shopType });
    if (photo.isSample) setPhoto(samplePhoto(shopType));
    setTemplateId(TEMPLATES.find((x) => x.shopType === shopType)!.id);
  }
  function set(field: Field, value: string) {
    setAd({ ...ad, [field]: value });
    setIsSampleText(false);
  }
  function clearText() {
    const empty = Object.fromEntries(Object.keys(ad).map((k) => [k, ""])) as unknown as AdData;
    setAd({ ...empty, shopType: ad.shopType, currency: ad.currency });
    setIsSampleText(false);
  }
  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    const result = await readPhoto(file);
    if ("error" in result) return setPhotoError(result.error);
    setPhotoError(null);
    if (!photo.isSample) URL.revokeObjectURL(photo.src);
    setPhoto({ src: result.src, isSample: false, zoom: 1, x: 0.5, y: 0.5 });
  }
  async function download() {
    if (firstProblem) return setShowProblems(true);
    if (!stage.current) return;
    setBusy(true);
    setExportError(false);
    try {
      const blob = await exportPng(stage.current, SIZES[size].w, SIZES[size].h);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `poster-${size}-${Date.now()}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    } catch {
      setExportError(true);
    } finally {
      setBusy(false);
    }
  }

  const field = (name: Field, opts: { label?: TextKey; required?: boolean; mode?: "decimal" | "tel" } = {}) => {
    const problem = problems[name];
    const visible = problem && (showProblems || name === "originalPrice");
    return (
      <label className="block">
        <span className="font-bold">{say(opts.label ?? name)}</span>
        {!opts.required && <span className="ml-2 text-sm text-ink/65">{say("optional")}</span>}
        <input className={inputClass} value={ad[name]} inputMode={opts.mode} aria-invalid={Boolean(visible)}
          data-testid={name} onChange={(e) => set(name, e.target.value)} />
        {visible && <span className="mt-1 block text-sm text-red-700">{say(problem)}</span>}
      </label>
    );
  };

  const sizes = SIZES[size];
  const posterWidth = Math.min(box.w, Math.floor((box.h * sizes.w) / sizes.h));
  const on = (n: number) => (step === n ? "block" : "hidden lg:block");

  return (
    <div className={`flex h-dvh flex-col lg:grid lg:grid-cols-[360px_1fr_340px] ${aiProblem ? "lg:grid-rows-[auto_auto_1fr]" : "lg:grid-rows-[auto_1fr]"}`}>
      <header className="flex items-center justify-between gap-3 border-b border-ink/15 bg-white px-4 py-2 lg:col-span-3">
        <p className="text-lg font-bold text-brand">{brand.name}</p>
        <button className="min-h-11 rounded-lg px-3 font-bold hover:bg-paper" onClick={() => setLang(lang === "km" ? "en" : "km")}>
          {lang === "km" ? "English" : "ខ្មែរ"}
        </button>
      </header>
      {aiProblem && (
        <p role="status" data-testid="ai-problem" className="bg-gold/30 px-4 py-2 text-sm lg:col-span-3">
          {say(AI_ERRORS[aiProblem].text)}
        </p>
      )}

      <main className="flex h-[38dvh] shrink-0 items-center justify-center bg-ink/10 p-3 lg:order-2 lg:h-auto lg:min-h-0 lg:p-8">
        <div ref={boxRef} className="flex h-full w-full items-center justify-center">
          {fonts === "error" && <p role="alert">{say("fontError")}</p>}
          {fonts === "loading" && <p>{say("loading")}</p>}
          {layout && posterWidth > 0 && (
            <div className="shadow-xl" data-testid="poster">
              <Poster layout={layout} image={image} view={photo} width={posterWidth} ref={stage} />
            </div>
          )}
        </div>
      </main>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 lg:contents">
        <div className="lg:order-1 lg:min-h-0 lg:space-y-6 lg:overflow-y-auto lg:border-r lg:border-ink/15 lg:bg-white lg:p-5">
          <section className={`${on(1)} space-y-4`}>
            <fieldset>
              <legend className="font-bold">{say("shopType")}</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {SHOP_TYPES.map((s) => (
                  <button key={s} aria-pressed={ad.shopType === s} onClick={() => chooseShop(s)} data-testid={`shop-${s}`}
                    className={`min-h-14 rounded-lg border px-1 text-sm font-bold leading-snug ${ad.shopType === s ? "border-brand bg-brand text-white" : "border-ink/25 bg-white"}`}>
                    {say(s)}
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <p className="font-bold">{say("photo")}</p>
              <label className="mt-2 flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-brand bg-brand/5 px-3 font-bold text-brand focus-within:outline-3 focus-within:outline-gold">
                <ImagePlus aria-hidden size={22} />
                {say(photo.isSample ? "choosePhoto" : "changePhoto")}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" data-testid="photo"
                  onChange={(e) => { void pickPhoto(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              {photoError && <p role="alert" className="mt-2 text-sm text-red-700">{say(photoError)}</p>}
              <p className={`mt-2 text-sm ${photo.isSample && showProblems ? "text-red-700" : "text-ink/75"}`}>
                {say(photo.isSample ? "samplePhoto" : "photoStays")}
              </p>
              {!photo.isSample && (
                <div className="mt-2">
                  {([["zoom", 1, 3], ["x", 0, 1], ["y", 0, 1]] as const).map(([key, min, max]) => (
                    <label key={key} className="flex min-h-11 items-center gap-3 text-sm">
                      <span className="w-28">{say(key === "zoom" ? "zoom" : key === "x" ? "moveX" : "moveY")}</span>
                      <input type="range" className="flex-1" min={min} max={max} step={0.01} value={photo[key]}
                        onChange={(e) => setPhoto({ ...photo, [key]: Number(e.target.value) })} />
                    </label>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className={`${on(2)} space-y-4`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{say("details")}</h2>
              <button className="min-h-11 rounded-lg px-2 text-sm font-bold text-brand underline" onClick={clearText}>{say("clear")}</button>
            </div>
            {field("productName", { required: true })}
            <div className="grid grid-cols-2 gap-3">
              {field("price", { required: true, mode: "decimal" })}
              {field("originalPrice", { mode: "decimal" })}
            </div>
            <fieldset>
              <legend className="font-bold">{say("currency")}</legend>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {(["USD", "KHR"] as const).map((c) => (
                  <button key={c} aria-pressed={ad.currency === c} onClick={() => setAd({ ...ad, currency: c })}
                    className={`min-h-11 rounded-lg border font-bold ${ad.currency === c ? "border-brand bg-brand text-white" : "border-ink/25 bg-white"}`}>
                    {c === "USD" ? "$ USD" : "៛ KHR"}
                  </button>
                ))}
              </div>
            </fieldset>
            {field("phone", { required: true, mode: "tel" })}
            {field("telegram")}
            {field("headline")}
            {field("promotion")}
            {field("businessName")}
            {field("description")}
            {field("details", { label: `details_${ad.shopType}` })}
            {field("location")}
          </section>
        </div>

        <section className={`${on(3)} space-y-5 lg:order-3 lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-ink/15 lg:bg-white lg:p-5`}>
          {layout && layout.tooLong.length > 0 && (
            <p role="alert" className="rounded-lg bg-gold/30 p-3 text-sm">
              {say("tooLong")} {layout.tooLong.map((f) => (f === "contact" ? `${say("phone")}, ${say("location")}` : f === "discount" ? "" : say(f))).join(", ")}
            </p>
          )}
          {showProblems && firstProblem && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{say(firstProblem)}</p>}
          {exportError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{say("exportError")}</p>}
          <fieldset>
            <legend className="font-bold">{say("size")}</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["portrait", "story"] as const).map((s) => (
                <button key={s} aria-pressed={size === s} onClick={() => setSize(s)} data-testid={`size-${s}`}
                  className={`min-h-12 rounded-lg border px-2 text-sm font-bold ${size === s ? "border-brand bg-brand text-white" : "border-ink/25 bg-white"}`}>
                  {say(s)}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="font-bold">{say("design")}</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {templates.map((x) => (
                <button key={x.id} aria-pressed={x.id === templateId} onClick={() => setTemplateId(x.id)} data-testid={`template-${x.id}`}
                  className={`flex flex-col items-center rounded-lg border-3 p-1 text-xs ${x.id === templateId ? "border-brand font-bold" : "border-transparent"}`}>
                  {fonts === "ready" && (
                    <Poster layout={layoutPoster(x, slow.ad, slow.size, measureInBrowser, slow.mainColor)} image={image} view={slow.photo} width={84} />
                  )}
                  <span className="mt-1">{x.name[lang]}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="font-bold">{say("color")}</legend>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button aria-pressed={!mainColor} onClick={() => setMainColor(undefined)}
                className={`min-h-11 rounded-lg border px-3 text-sm font-bold ${mainColor ? "border-ink/25 bg-white" : "border-brand bg-brand text-white"}`}>
                {say("original")}
              </button>
              {COLORS.map((c) => (
                <button key={c} aria-label={c} aria-pressed={mainColor === c} onClick={() => setMainColor(c)} style={{ background: c }}
                  className={`size-11 rounded-lg ${mainColor === c ? "ring-3 ring-gold ring-offset-2" : ""}`} />
              ))}
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="color" className="size-11 cursor-pointer" value={mainColor ?? template.palette.main} onChange={(e) => setMainColor(e.target.value)} />
                {say("ownColor")}
              </label>
            </div>
          </fieldset>
          <button onClick={() => void download()} disabled={busy || !layout || !image} data-testid="download"
            className="hidden min-h-13 w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 text-lg lg:flex font-bold text-white disabled:opacity-60">
            <Download aria-hidden size={22} /> {say(busy ? "working" : "download")}
          </button>
        </section>
      </div>

      <nav className="flex gap-2 border-t border-ink/15 bg-white p-3 lg:hidden">
        <button disabled={step === 1} onClick={() => setStep(step === 3 ? 2 : 1)} className="min-h-12 flex-1 rounded-lg border border-ink/25 font-bold disabled:opacity-40">{say("back")}</button>
        <span className="flex items-center px-2 text-sm">{step} / 3</span>
        {step < 3 ? (
          <button onClick={() => setStep(step === 1 ? 2 : 3)} data-testid="next" className="min-h-12 flex-1 rounded-lg bg-brand font-bold text-white">{say("next")}</button>
        ) : (
          <button onClick={() => void download()} disabled={busy || !layout || !image} data-testid="download-phone"
            className="flex min-h-12 flex-[1.6] items-center justify-center gap-2 rounded-lg bg-brand font-bold text-white disabled:opacity-60">
            <Download aria-hidden size={20} /> {say(busy ? "working" : "download")}
          </button>
        )}
      </nav>
    </div>
  );
}
