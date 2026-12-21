import { createHash, timingSafeEqual } from "node:crypto";
import type { z } from "zod";
import { both } from "../i18n";
import { ACCESS_HEADER, AI_ERRORS, type AiErrorCode } from "./errors";
import { allStrings, findInvented, type FormFacts, type Invented } from "./guard";

/**
 * Server only. Runs one AI request: key check, access code, input check, daily limit,
 * Gemini call with a 30 second limit, output check, invented-number check, one retry.
 * Never returns made-up output: if something fails, the answer is an error.
 */

export const DEFAULT_MODEL = "gemini-3.8-flash";
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_DAILY_LIMIT = 50;

export type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };

export interface AiTask<I, O> {
  input: z.ZodType<I, unknown>;
  output: z.ZodType<O, unknown>;
  geminiSchema: object;
  system: (input: I) => string;
  parts: (input: I) => GeminiPart[];
  /** The owner's own form values. Only these prices, percentages and contacts may appear. */
  form: (input: I) => FormFacts;
}

class AiFailure extends Error {
  constructor(public code: AiErrorCode) {
    super(code);
  }
}

export function fail(code: AiErrorCode, extra: Record<string, unknown> = {}): Response {
  return Response.json({ ok: false, error: code, message: both(AI_ERRORS[code].text), ...extra }, { status: AI_ERRORS[code].status });
}

function env(name: string): string {
  return process.env[name]?.trim() ?? "";
}
function envNumber(name: string, fallback: number): number {
  const n = Number(env(name));
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** What is missing on the server for AI to work, or null if it is set up. Says nothing secret. */
export function aiSetupProblem(): "no_key" | "no_access_setup" | null {
  if (!env("GEMINI_API_KEY")) return "no_key";
  if (!env("ACCESS_CODE")) return "no_access_setup";
  return null;
}

function sameCode(given: string, expected: string): boolean {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/** Counts AI requests per day (Cambodia time). Kept in memory, so it resets when the server restarts. */
const usage = { day: "", count: 0 };
function today(now: Date): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Phnom_Penh" });
}
function takeDailySlot(limit: number, now = new Date()): boolean {
  const day = today(now);
  if (usage.day !== day) Object.assign(usage, { day, count: 0 });
  if (usage.count >= limit) return false;
  usage.count += 1;
  return true;
}
/** For tests only. */
export function resetDailyUsage() {
  Object.assign(usage, { day: "", count: 0 });
}

async function callGemini(key: string, system: string, parts: GeminiPart[], schema: object, signal: AbortSignal): Promise<string> {
  const model = env("GEMINI_MODEL") || DEFAULT_MODEL;
  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts }],
        generationConfig: { responseMimeType: "application/json", responseSchema: schema },
      }),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw new AiFailure("timeout");
    console.error("[ai] network error", error instanceof Error ? error.message : error);
    throw new AiFailure("failed");
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`[ai] Gemini answered ${res.status}`, body.slice(0, 300));
    if (res.status === 401 || res.status === 403 || /API_KEY_INVALID|API key not valid/i.test(body)) throw new AiFailure("key_rejected");
    if (res.status === 429 || res.status === 503) throw new AiFailure("busy");
    throw new AiFailure("failed");
  }
  const data = (await res.json().catch(() => null)) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  } | null;
  return (data?.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("");
}

type Check<O> = { ok: true; value: O } | { ok: false; code: "bad_output" | "invented"; invented?: Invented[] };

function checkAnswer<O>(raw: string, schema: z.ZodType<O, unknown>, form: FormFacts): Check<O> {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, code: "bad_output" };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return { ok: false, code: "bad_output" };
  const invented = allStrings(parsed.data).flatMap((s) => findInvented(s, form));
  if (invented.length) return { ok: false, code: "invented", invented };
  return { ok: true, value: parsed.data };
}

const RETRY_NOTE = {
  bad_output: "Your last answer was not valid JSON in the required shape. Answer again with only the JSON object, exactly in the required shape.",
  invented: "Your last answer contained a price, percentage, phone number or contact. Answer again and write NO prices, NO percentages, NO discounts, NO phone numbers and NO usernames or links. The app adds those itself.",
};

export async function runAiTask<I, O>(request: Request, task: AiTask<I, O>): Promise<Response> {
  const problem = aiSetupProblem();
  if (problem) return fail(problem);
  const key = env("GEMINI_API_KEY");
  const accessCode = env("ACCESS_CODE");
  if (!sameCode(request.headers.get(ACCESS_HEADER) ?? "", accessCode)) return fail("bad_code");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("bad_input");
  }
  const input = task.input.safeParse(body);
  if (!input.success) return fail("bad_input", { fields: input.error.issues.map((i) => i.path.join(".")) });

  if (!takeDailySlot(envNumber("AI_DAILY_LIMIT", DEFAULT_DAILY_LIMIT))) return fail("limit");

  const signal = AbortSignal.timeout(envNumber("AI_TIMEOUT_MS", DEFAULT_TIMEOUT_MS));
  const form = task.form(input.data);
  const system = task.system(input.data);
  const parts = task.parts(input.data);
  try {
    let last: Check<O> | null = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      const retryParts = last && !last.ok ? [...parts, { text: RETRY_NOTE[last.code] }] : parts;
      const raw = await callGemini(key, system, retryParts, task.geminiSchema, signal);
      last = checkAnswer(raw, task.output, form);
      if (last.ok) return Response.json({ ok: true, result: last.value });
      console.warn(`[ai] attempt ${attempt} rejected: ${last.code}`, last.invented ?? "");
    }
    // Only the error goes back. The rejected AI text is never shown.
    return fail(last && !last.ok ? last.code : "bad_output");
  } catch (error) {
    if (error instanceof AiFailure) return fail(error.code);
    if (signal.aborted) return fail("timeout");
    console.error("[ai] unexpected error", error);
    return fail("failed");
  }
}
