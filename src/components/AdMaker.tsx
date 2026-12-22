"use client";

import type Konva from "konva";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Download, ImagePlus, Minus, Plus, RotateCcw, Undo2 } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { brand } from "@/config/brand";
import { FIELD_MAX, SAMPLES, samplePhotoSrc, SHOP_TYPES, SIZES, type AdData, type PhotoView, type ShopType, type SizeId } from "@/lib/ad";
import { AI_ERRORS } from "@/lib/ai/errors";
import { t, type Lang, type TextKey } from "@/lib/i18n";
import { clampAdjust, layoutPoster, measureInBrowser, type Adjustments, type PartInfo } from "@/lib/layout";
import { readPhoto } from "@/lib/photo";
import { discountPercent, parsePrice } from "@/lib/price";
import { TEMPLATES } from "@/templates";
import AiHelper, { type AiField } from "./AiHelper";
import Logo from "./Logo";
import { useBox, useHistory, useImage, usePosterFonts } from "./hooks";
import Poster, { exportPng, type PartChange } from "./Poster";

const samplePhoto = (shop: ShopType): PhotoView => ({ src: samplePhotoSrc(shop), isSample: true, zoom: 1, x: 0.5, y: 0.5 });
const COLORS = ["#BF2C1B", "#D9541E", "#1F5B3F", "#0E6E7C", "#2340D9", "#5B2A86", "#8E2745", "#22252B"];
const inputClass = "mt-1 block min-h-11 w-full rounded-lg border border-ink/25 bg-white px-3 py-2 text-base";
/** One press of an arrow button moves a part this many poster pixels. */
const STEP = 24;

type Field = Exclude<keyof AdData, "shopType" | "currency">;
/** Set by the server when the Gemini key or access code is missing. */
export type AiSetupProblem = "no_key" | "no_access_setup" | null;

/** Everything the owner can undo. */
interface Doc {
  ad: AdData;
  isSampleText: boolean;
  photo: PhotoView;
  templateId: string;
  size: SizeId;
  mainColor?: string;
  /** Moved and resized parts, kept per design and size. */
  adjust: Record<string, Adjustments>;
}

/** The first poster: the sample shop for the chosen shop type. */
const firstDoc = (shop: ShopType): Doc => ({
  ad: SAMPLES[shop],
  isSampleText: true,
  photo: samplePhoto(shop),
  templateId: TEMPLATES.find((x) => x.shopType === shop)!.id,
  size: "portrait",
  adjust: {},
});
const adjustKey = (templateId: string, size: SizeId) => `${templateId}:${size}`;

export default function AdMaker({ aiProblem = null, aiDetails = false, shop = "food", lang: firstLang = "km" }: {
  aiProblem?: AiSetupProblem;
  /** Show which server setting is missing. Only while developing; shop owners get a plain message. */
  aiDetails?: boolean;
  /** Shop type and language chosen on the home page. */
  shop?: ShopType;
  lang?: Lang;
}) {
  const fonts = usePosterFonts();
  const [lang, setLang] = useState<Lang>(firstLang);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const history = useHistory<Doc>(firstDoc(shop));
  const doc = history.value;
  const { ad, photo, templateId, size, mainColor } = doc;
  const update = (change: Partial<Doc> | ((d: Doc) => Partial<Doc>), key: string | null = null) =>
    history.set((d) => ({ ...d, ...(typeof change === "function" ? change(d) : change) }), key);
  const [photoError, setPhotoError] = useState<TextKey | null>(null);
  const [busy, setBusy] = useState(false);
  /** A new photo is being read. Download waits for it, so the poster never goes out with the old one. */
  const [photoBusy, setPhotoBusy] = useState(false);
  const [exportError, setExportError] = useState(false);
  const [showProblems, setShowProblems] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const stage = useRef<Konva.Stage>(null);
  const [boxRef, box] = useBox();
  const image = useImage(photo.src);
  const slow = useDeferredValue(doc);
  const say = (key: TextKey) => t(key, lang);

  const template = TEMPLATES.find((x) => x.id === templateId)!;
  const adjust = doc.adjust[adjustKey(templateId, size)];
  const layout = useMemo(
    () => (fonts === "ready" ? layoutPoster(template, ad, size, measureInBrowser, mainColor, adjust) : null),
    [fonts, template, ad, size, mainColor, adjust],
  );
  const templates = useMemo(
    () => [...TEMPLATES].sort((a, b) => Number(b.shopType === ad.shopType) - Number(a.shopType === ad.shopType)),
    [ad.shopType],
  );
  const selectedPart = layout?.parts.find((p) => p.part === selected) ?? null;

  const undoHistory = history.undo;
  // Ctrl+Z (or ⌘Z) undoes, except while typing in a field, where the browser's own undo works.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        setSelected(null);
        undoHistory();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undoHistory]);

  const price = parsePrice(ad.price);
  const problems: Partial<Record<Field | "photo", TextKey>> = {};
  if (photo.isSample) problems.photo = "needPhoto";
  if (!ad.productName.trim()) problems.productName = "needName";
  if (!price) problems.price = "needPrice";
  if (ad.originalPrice.trim() && price && !discountPercent(price, parsePrice(ad.originalPrice))) problems.originalPrice = "badOldPrice";
  if (!ad.phone.trim() && !ad.telegram.trim()) problems.phone = "needContact";
  const firstProblem = Object.values(problems)[0];

  function chooseShop(shopType: ShopType) {
    setSelected(null);
    update((d) => ({
      ad: d.isSampleText ? SAMPLES[shopType] : { ...d.ad, shopType },
      photo: d.photo.isSample ? samplePhoto(shopType) : d.photo,
      templateId: TEMPLATES.find((x) => x.shopType === shopType)!.id,
    }));
  }
  function set(field: Field, value: string, key: string | null = `field:${field}`) {
    update((d) => ({ ad: { ...d.ad, [field]: value }, isSampleText: false }), key);
  }
  function applyAi(field: AiField, value: string) {
    set(field, value.slice(0, FIELD_MAX[field]), null);
  }
  function clearText() {
    const empty = Object.fromEntries(Object.keys(ad).map((k) => [k, ""])) as unknown as AdData;
    update({ ad: { ...empty, shopType: ad.shopType, currency: ad.currency }, isSampleText: false });
  }
  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoBusy(true);
    const result = await readPhoto(file).finally(() => setPhotoBusy(false));
    if ("error" in result) return setPhotoError(result.error);
    setPhotoError(null);
    // The old photo is kept in memory, so undo can bring it back.
    update({ photo: { src: result.src, isSample: false, zoom: 1, x: 0.5, y: 0.5 } });
  }
  function changePart(part: number, change: PartChange, key: string | null = null) {
    update((d) => {
      const k = adjustKey(d.templateId, d.size);
      const now = d.adjust[k]?.[part] ?? { dx: 0, dy: 0, s: 1 };
      const tpl = TEMPLATES.find((x) => x.id === d.templateId)!;
      const next = clampAdjust(tpl, d.size, part, { dx: now.dx + change.ddx, dy: now.dy + change.ddy, s: now.s * change.ratio });
      return { adjust: { ...d.adjust, [k]: { ...d.adjust[k], [part]: next } } };
    }, key);
  }
  function resetPart(part: number) {
    update((d) => {
      const k = adjustKey(d.templateId, d.size);
      const rest = { ...d.adjust[k] };
      delete rest[part];
      return { adjust: { ...d.adjust, [k]: rest } };
    });
  }
  function undo() {
    setSelected(null);
    history.undo();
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

  const partName = (p: PartInfo) => say(p.label === "badge" ? "partBadge" : p.label === "price" ? "partPrice" : p.label === "contact" ? "phone" : p.label === "discount" ? "partBadge" : p.label);

  const field = (name: Field, opts: { label?: TextKey; required?: boolean; mode?: "decimal" | "tel" } = {}) => {
    const problem = problems[name];
    const visible = problem && (showProblems || name === "originalPrice");
    return (
      <label className="block">
        <span className="font-bold">{say(opts.label ?? name)}</span>
        {!opts.required && <span className="ml-2 text-sm text-ink/65">{say("optional")}</span>}
        <input className={inputClass} value={ad[name]} inputMode={opts.mode} aria-invalid={Boolean(visible)} maxLength={FIELD_MAX[name]}
          data-testid={name} onChange={(e) => set(name, e.target.value)} />
        {visible && <span className="mt-1 block text-sm text-red-700">{say(problem)}</span>}
      </label>
    );
  };

  const sizes = SIZES[size];
  const posterWidth = Math.min(box.w, Math.floor((box.h * sizes.w) / sizes.h));
  const on = (n: number) => (step === n ? "block step-in" : "hidden lg:block");
  const iconButton = "flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-ink/25 bg-white px-2 text-sm font-bold";

  return (
    <div className={`flex h-dvh flex-col lg:grid lg:grid-cols-[360px_1fr_340px] ${aiProblem && aiDetails ? "lg:grid-rows-[auto_auto_1fr]" : "lg:grid-rows-[auto_1fr]"}`}>
      <header className="flex items-center justify-between gap-2 border-b border-ink/15 bg-white px-4 py-2 lg:col-span-3">
        <Link href={lang === "en" ? "/?lang=en" : "/"} className="flex min-h-11 min-w-0 items-center text-base sm:text-lg" title={say("home")} aria-label={`${brand.name}, ${say("home")}`} data-testid="home-link">
          <Logo size={30} nameClass="max-[319px]:hidden" />
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          <button className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg px-2 font-bold hover:bg-paper disabled:opacity-40 sm:px-3"
            disabled={!history.canUndo} onClick={undo} data-testid="undo" title={`${say("undo")} (Ctrl+Z)`} aria-label={say("undo")}>
            <Undo2 aria-hidden size={20} /> <span className="hidden min-[400px]:inline">{say("undo")}</span>
          </button>
          <button className="min-h-11 rounded-lg px-3 font-bold hover:bg-paper" onClick={() => setLang(lang === "km" ? "en" : "km")}>
            {lang === "km" ? "English" : "ខ្មែរ"}
          </button>
        </div>
      </header>
      {aiProblem && aiDetails && (
        <p role="status" data-testid="ai-problem" className="bg-gold/30 px-4 py-2 text-sm lg:col-span-3">
          {say(AI_ERRORS[aiProblem].text)}
        </p>
      )}

      <main className="flex h-[38dvh] shrink-0 items-center justify-center bg-ink/10 p-3 lg:order-2 lg:h-auto lg:min-h-0 lg:p-8">
        <div ref={boxRef} className="flex h-full w-full items-center justify-center">
          {fonts === "error" && <p role="alert">{say("fontError")}</p>}
          {fonts === "loading" && posterWidth > 0 && (
            <div className="skeleton" style={{ width: posterWidth, aspectRatio: `${sizes.w} / ${sizes.h}` }} role="status" aria-label={say("loading")} />
          )}
          {layout && posterWidth > 0 && (
            <div key={`${templateId}:${size}`} className={`poster-in relative shadow-xl ${photoBusy ? "skeleton" : ""}`} data-testid="poster" aria-busy={photoBusy}>
              <Poster layout={layout} image={image} view={photo} width={posterWidth} ref={stage}
                editable selected={selectedPart ? selected : null} onSelect={setSelected} onChange={(part, c) => changePart(part, c)} />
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
                    className={`min-h-14 rounded-lg border px-1 text-sm font-bold leading-snug ${ad.shopType === s ? "border-ink bg-ink text-white" : "border-ink/25 bg-white"}`}>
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
                        onChange={(e) => update((d) => ({ photo: { ...d.photo, [key]: Number(e.target.value) } }), `photo:${key}`)} />
                    </label>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className={`${on(2)} space-y-4`}>
            <AiHelper ad={ad} photo={photo} lang={lang} setupProblem={aiProblem} setupDetails={aiDetails} onUse={applyAi} />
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
                  <button key={c} aria-pressed={ad.currency === c} onClick={() => update((d) => ({ ad: { ...d.ad, currency: c } }))}
                    className={`min-h-11 rounded-lg border font-bold ${ad.currency === c ? "border-ink bg-ink text-white" : "border-ink/25 bg-white"}`}>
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
                <button key={s} aria-pressed={size === s} onClick={() => { setSelected(null); update({ size: s }); }} data-testid={`size-${s}`}
                  className={`min-h-12 rounded-lg border px-2 text-sm font-bold ${size === s ? "border-ink bg-ink text-white" : "border-ink/25 bg-white"}`}>
                  {say(s)}
                </button>
              ))}
            </div>
          </fieldset>

          {layout && layout.parts.length > 0 && (
            <fieldset data-testid="move-parts">
              <legend className="font-bold">{say("movePart")}</legend>
              <p className="text-sm text-ink/75">{say("editHint")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {layout.parts.map((p) => (
                  <button key={p.part} aria-pressed={selected === p.part} data-testid={`part-${p.label}`}
                    onClick={() => setSelected(selected === p.part ? null : p.part)}
                    className={`min-h-11 rounded-lg border px-3 text-sm font-bold ${selected === p.part ? "border-ink bg-ink text-white" : "border-ink/25 bg-white"}`}>
                    {partName(p)}
                  </button>
                ))}
              </div>
              {selectedPart && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {([["moveLeft", ArrowLeft, -STEP, 0], ["moveUp", ArrowUp, 0, -STEP], ["moveDown", ArrowDown, 0, STEP], ["moveRight", ArrowRight, STEP, 0]] as const).map(
                    ([label, Icon, ddx, ddy]) => (
                      <button key={label} className={iconButton} aria-label={say(label)} title={say(label)} data-testid={label}
                        onClick={() => changePart(selectedPart.part, { ddx, ddy, ratio: 1 }, `move:${selectedPart.part}`)}>
                        <Icon aria-hidden size={20} />
                      </button>
                    ),
                  )}
                  <button className={iconButton} data-testid="smaller" onClick={() => changePart(selectedPart.part, { ddx: 0, ddy: 0, ratio: 1 / 1.1 }, `size:${selectedPart.part}`)}>
                    <Minus aria-hidden size={18} /> {say("smaller")}
                  </button>
                  <button className={iconButton} data-testid="bigger" onClick={() => changePart(selectedPart.part, { ddx: 0, ddy: 0, ratio: 1.1 }, `size:${selectedPart.part}`)}>
                    <Plus aria-hidden size={18} /> {say("bigger")}
                  </button>
                  <button className={iconButton} data-testid="reset-part" onClick={() => resetPart(selectedPart.part)}>
                    <RotateCcw aria-hidden size={18} /> {say("resetPart")}
                  </button>
                  <button className={`${iconButton} border-ink bg-ink text-white`} onClick={() => setSelected(null)}>{say("done")}</button>
                </div>
              )}
            </fieldset>
          )}

          <fieldset>
            <legend className="font-bold">{say("design")}</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {templates.map((x) => (
                <button key={x.id} aria-pressed={x.id === templateId} onClick={() => { setSelected(null); update({ templateId: x.id }); }} data-testid={`template-${x.id}`}
                  className={`flex flex-col items-center rounded-lg border-3 p-1 text-xs ${x.id === templateId ? "border-ink font-bold" : "border-transparent"}`}>
                  {fonts === "ready" && (
                    <Poster layout={layoutPoster(x, slow.ad, slow.size, measureInBrowser, slow.mainColor, slow.adjust[adjustKey(x.id, slow.size)])}
                      image={image} view={slow.photo} width={84} />
                  )}
                  <span className="mt-1">{x.name[lang]}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="font-bold">{say("color")}</legend>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button aria-pressed={!mainColor} onClick={() => update({ mainColor: undefined })}
                className={`min-h-11 rounded-lg border px-3 text-sm font-bold ${mainColor ? "border-ink/25 bg-white" : "border-ink bg-ink text-white"}`}>
                {say("original")}
              </button>
              {COLORS.map((c) => (
                <button key={c} aria-label={c} aria-pressed={mainColor === c} onClick={() => update({ mainColor: c })} style={{ background: c }}
                  className={`size-11 rounded-lg ${mainColor === c ? "ring-3 ring-gold ring-offset-2" : ""}`} />
              ))}
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="color" className="size-11 cursor-pointer" value={mainColor ?? template.palette.main} onChange={(e) => update({ mainColor: e.target.value }, "color")} />
                {say("ownColor")}
              </label>
            </div>
          </fieldset>
          <button onClick={() => void download()} disabled={busy || photoBusy || !layout || !image} data-testid="download"
            className="hidden min-h-13 w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 text-lg lg:flex font-bold text-white disabled:opacity-60">
            <Download aria-hidden size={22} /> {say(busy ? "working" : "download")}
          </button>
        </section>
      </div>

      <nav className="flex gap-2 border-t border-ink/15 bg-white p-3 lg:hidden">
        <button disabled={step === 1} onClick={() => setStep(step === 3 ? 2 : 1)} className="min-h-12 flex-1 rounded-lg border border-ink/25 font-bold disabled:opacity-40">{say("back")}</button>
        <span className="flex items-center px-2 text-sm">{step} / 3</span>
        {step < 3 ? (
          <button onClick={() => setStep(step === 1 ? 2 : 3)} data-testid="next" className="min-h-12 flex-1 rounded-lg bg-ink font-bold text-white">{say("next")}</button>
        ) : (
          <button onClick={() => void download()} disabled={busy || photoBusy || !layout || !image} data-testid="download-phone"
            className="flex min-h-12 flex-[1.6] items-center justify-center gap-2 rounded-lg bg-ink font-bold text-white disabled:opacity-60">
            <Download aria-hidden size={20} /> {say(busy ? "working" : "download")}
          </button>
        )}
      </nav>
    </div>
  );
}
