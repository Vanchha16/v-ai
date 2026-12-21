import { ACCESS_HEADER, AI_ERRORS, type AiErrorCode } from "./errors";

/** Browser side of the AI. The key never comes here; only the owner's access code is sent. */

export type AiAnswer<T> = { ok: true; result: T } | { ok: false; error: AiErrorCode };

/** A little longer than the server's own 30 second limit, so the server's message arrives first. */
const CLIENT_TIMEOUT_MS = 35_000;

export async function askAi<T>(path: "/api/analyze" | "/api/generate", body: unknown, accessCode: string): Promise<AiAnswer<T>> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json", [ACCESS_HEADER]: accessCode },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
    });
  } catch (error) {
    return { ok: false, error: error instanceof DOMException && error.name === "TimeoutError" ? "timeout" : "failed" };
  }
  const data = (await res.json().catch(() => null)) as { ok?: boolean; result?: T; error?: string } | null;
  if (res.ok && data?.ok && data.result) return { ok: true, result: data.result };
  const code = data?.error && data.error in AI_ERRORS ? (data.error as AiErrorCode) : "failed";
  return { ok: false, error: code };
}

/** Makes the photo small (1024 px) before it is sent, to save time and data. */
export async function photoForAi(src: string, maxSide = 1024): Promise<{ mimeType: "image/jpeg"; data: string }> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { mimeType: "image/jpeg", data: canvas.toDataURL("image/jpeg", 0.85).split(",")[1] };
}

const ACCESS_KEY = "v-ai-access-code";
export function loadAccessCode(): string {
  try {
    return localStorage.getItem(ACCESS_KEY) ?? "";
  } catch {
    return "";
  }
}
export function saveAccessCode(code: string) {
  try {
    localStorage.setItem(ACCESS_KEY, code);
  } catch {
    // Private mode: the code is kept only until the page closes.
  }
}

/** Copies text. Falls back to the old way on browsers without the clipboard API. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const done = document.execCommand("copy");
    area.remove();
    return done;
  }
}
