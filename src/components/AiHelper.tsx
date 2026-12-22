"use client";

import { Check, Copy, ImageUp, Sparkles } from "lucide-react";
import { useState } from "react";
import type { AdData, PhotoView } from "@/lib/ad";
import { askAi, copyText, loadAccessCode, photoForAi, saveAccessCode } from "@/lib/ai/client";
import { AI_ERRORS, type AiErrorCode } from "@/lib/ai/errors";
import type { AnalyzeResult, GenerateResult } from "@/lib/ai/schemas";
import { captionWithFacts } from "@/lib/caption";
import { t, type Lang, type TextKey } from "@/lib/i18n";

/** Fields the AI may fill. Never price, promotion or contacts. */
export type AiField = "productName" | "description" | "details" | "headline";

type Problem = { kind: "ai"; code: AiErrorCode } | { kind: "form"; key: TextKey };
const button = "flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-3 font-bold disabled:opacity-50";

export default function AiHelper({ ad, photo, lang, setupProblem, setupDetails = false, onUse }: {
  ad: AdData;
  photo: PhotoView;
  lang: Lang;
  /** Set when the server has no key or access code. Then the buttons are off. */
  setupProblem: AiErrorCode | null;
  /** Say which server setting is missing (while developing), instead of the plain message. */
  setupDetails?: boolean;
  onUse: (field: AiField, value: string) => void;
}) {
  const say = (key: TextKey) => t(key, lang);
  const [code, setCode] = useState(loadAccessCode);
  const [busy, setBusy] = useState<"analyze" | "generate" | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResult | null>(null);
  const [written, setWritten] = useState<GenerateResult | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  async function run(kind: "analyze" | "generate") {
    if (!code.trim()) return setProblem({ kind: "form", key: "aiNeedCode" });
    if (kind === "analyze" && photo.isSample) return setProblem({ kind: "form", key: "aiNeedPhoto" });
    if (kind === "generate" && !ad.productName.trim()) return setProblem({ kind: "form", key: "needName" });
    setBusy(kind);
    setProblem(null);
    try {
      if (kind === "analyze") {
        const image = await photoForAi(photo.src).catch(() => null);
        if (!image) return setProblem({ kind: "form", key: "photoBad" });
        const answer = await askAi<AnalyzeResult>("/api/analyze", { lang, shopType: ad.shopType, image, form: ad }, code.trim());
        if (answer.ok) setAnalysis(answer.result);
        else setProblem({ kind: "ai", code: answer.error });
      } else {
        const answer = await askAi<GenerateResult>("/api/generate", { lang, form: ad }, code.trim());
        if (answer.ok) setWritten(answer.result);
        else setProblem({ kind: "ai", code: answer.error });
      }
    } finally {
      setBusy(null);
    }
  }

  async function copy(i: number, text: string) {
    const ok = await copyText(text);
    setCopyFailed(!ok);
    setCopied(ok ? i : null);
    if (ok) setTimeout(() => setCopied((c) => (c === i ? null : c)), 2000);
  }

  const suggestion = (field: AiField, value: string, id: string) =>
    value.trim() && (
      <li key={id} className="flex items-center gap-2 rounded-lg bg-white p-2">
        <span className="flex-1">
          <span className="block text-xs text-ink/65">{say(field)}</span>
          {value}
        </span>
        <button className="min-h-11 shrink-0 rounded-lg border border-brand px-3 text-sm font-bold text-brand disabled:opacity-50"
          disabled={ad[field] === value} data-testid={`use-${id}`} onClick={() => onUse(field, value)}>
          {ad[field] === value ? <Check aria-label={say("use")} size={18} /> : say("use")}
        </button>
      </li>
    );

  return (
    <section className="space-y-3 rounded-xl border border-brand/30 bg-brand/5 p-3" aria-labelledby="ai-help" data-testid="ai-help">
      <h2 id="ai-help" className="flex items-center gap-2 text-lg font-bold">
        <Sparkles aria-hidden size={20} className="text-brand" /> {say("aiHelp")}
      </h2>
      {setupProblem ? (
        <p role="status" className="rounded-lg bg-gold/30 p-3 text-sm" data-testid="ai-off">
          {say(setupDetails ? AI_ERRORS[setupProblem].text : "aiUnavailable")}
        </p>
      ) : (
        <>
          <p className="text-sm text-ink/75">{say("aiCheck")}</p>
          <label className="block">
            <span className="text-sm font-bold">{say("accessCode")}</span>
            <input className="mt-1 block min-h-11 w-full rounded-lg border border-ink/25 bg-white px-3 py-2 text-base" type="password"
              autoComplete="off" value={code} data-testid="access-code"
              onChange={(e) => { setCode(e.target.value); saveAccessCode(e.target.value); }} />
          </label>
          <div>
            <button className={`${button} border-2 border-brand bg-white text-brand`} disabled={busy !== null}
              data-testid="ai-analyze" onClick={() => void run("analyze")}>
              <ImageUp aria-hidden size={20} /> {say(busy === "analyze" ? "aiWorking" : "aiFromPhoto")}
            </button>
            <p className="mt-1 text-xs text-ink/65">{say("aiPhotoNote")}</p>
          </div>
          <button className={`${button} bg-brand text-white`} disabled={busy !== null} data-testid="ai-generate" onClick={() => void run("generate")}>
            <Sparkles aria-hidden size={20} /> {say(busy === "generate" ? "aiWorking" : "aiWrite")}
          </button>
        </>
      )}

      {busy && (
        // Grey lines where the AI's suggestions will appear.
        <div className="space-y-2" aria-hidden data-testid="ai-skeleton">
          <div className="skeleton h-4 w-1/3 rounded" />
          {[92, 78, 85].map((w) => <div key={w} className="skeleton h-10 rounded-lg" style={{ width: `${w}%` }} />)}
        </div>
      )}

      {problem && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800" data-testid="ai-error">
          {say(problem.kind === "ai" ? AI_ERRORS[problem.code].text : problem.key)}
        </p>
      )}

      {analysis && (
        <div className="fade-in" data-testid="ai-suggestions">
          <h3 className="font-bold">{say("aiSuggestions")}</h3>
          {!analysis.isProduct && <p className="my-1 rounded-lg bg-gold/30 p-2 text-sm">{say("aiNotProduct")}</p>}
          <ul className="mt-1 space-y-1">
            {suggestion("productName", analysis.productName, "a-productName")}
            {suggestion("description", analysis.description, "a-description")}
            {suggestion("details", analysis.details, "a-details")}
            {analysis.headlines.map((h, i) => suggestion("headline", h, `a-headline-${i}`))}
          </ul>
        </div>
      )}

      {written && (
        <div className="space-y-3" data-testid="ai-written">
          <ul className="space-y-1">
            {written.headlines.map((h, i) => suggestion("headline", h, `g-headline-${i}`))}
            {suggestion("description", written.description, "g-description")}
          </ul>
          <div>
            <h3 className="font-bold">{say("captions")}</h3>
            <p className="text-xs text-ink/65">{say("captionNote")}</p>
            {copyFailed && <p role="alert" className="mt-1 text-sm text-red-800">{say("copyFailed")}</p>}
            <ol className="mt-2 space-y-2">
              {written.captions.map((c, i) => {
                const full = captionWithFacts(c, ad, lang);
                return (
                  <li key={i} className="rounded-lg bg-white p-3">
                    <p className="whitespace-pre-line text-sm" data-testid={`caption-${i}`}>{full}</p>
                    <button className="mt-2 flex min-h-11 items-center gap-2 rounded-lg border border-ink/25 px-3 text-sm font-bold"
                      data-testid={`copy-${i}`} onClick={() => void copy(i, full)}>
                      {copied === i ? <Check aria-hidden size={18} /> : <Copy aria-hidden size={18} />}
                      {say(copied === i ? "copied" : "copy")}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}
