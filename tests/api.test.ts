import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as analyze } from "../src/app/api/analyze/route";
import { POST as generate } from "../src/app/api/generate/route";
import { resetDailyUsage } from "../src/lib/ai/server";

/** A fake Gemini. No real AI is called in these tests. */
function geminiAnswers(...answers: (object | string)[]) {
  const fetch = vi.fn(async () => {
    // Gives the answers in order, then keeps giving the last one.
    const answer = answers.length > 1 ? answers.shift()! : answers[0];
    const text = typeof answer === "string" ? answer : JSON.stringify(answer);
    return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const goodGenerate = {
  headlines: ["ត្រជាក់ចិត្ត ពេលរសៀល", "កាហ្វេឆ្ងាញ់ រាល់ថ្ងៃ", "ភ្លក់ហើយ ចង់មកទៀត"],
  description: "កាហ្វេក្រអូប ផ្អែមល្មម",
  captions: ["ក្តៅៗ ☕ #កាហ្វេ", "មកភ្លក់ទាំងអស់គ្នា! #ភ្នំពេញ", "កាហ្វេទឹកដោះគោទឹកកក #coffee"],
};
const form = {
  shopType: "food",
  productName: "កាហ្វេទឹកដោះគោទឹកកក",
  price: "1.50",
  originalPrice: "2.00",
  currency: "USD",
  phone: "012 345 678",
};

function post(route: (r: Request) => Promise<Response>, body: unknown, code = "secret-123") {
  return route(
    new Request("http://localhost/api/x", {
      method: "POST",
      headers: { "content-type": "application/json", "x-access-code": code },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  resetDailyUsage();
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubEnv("ACCESS_CODE", "secret-123");
  vi.stubEnv("AI_DAILY_LIMIT", "");
  vi.stubEnv("AI_TIMEOUT_MS", "");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("/api/generate", () => {
  it("says clearly when the API key is missing, and never calls the AI", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const fetch = geminiAnswers(goodGenerate);
    const res = await post(generate, { form });
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body).toMatchObject({ ok: false, error: "no_key" });
    expect(body.message.en).toContain("GEMINI_API_KEY is missing");
    expect(body.message.km).toContain("GEMINI_API_KEY");
    expect(body.result).toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("is closed when no access code is set on the server", async () => {
    vi.stubEnv("ACCESS_CODE", "");
    const res = await post(generate, { form });
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe("no_access_setup");
  });

  it("refuses a wrong access code", async () => {
    const fetch = geminiAnswers(goodGenerate);
    const res = await post(generate, { form }, "wrong");
    expect(res.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses bad input", async () => {
    const fetch = geminiAnswers(goodGenerate);
    expect((await post(generate, "not json")).status).toBe(400);
    const res = await post(generate, { form: { ...form, productName: "" } });
    expect(res.status).toBe(400);
    expect((await res.json()).fields).toContain("form.productName");
    expect((await post(generate, { form: { ...form, phone: "1".repeat(500) } })).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns checked AI text, and sends the key only in a header", async () => {
    const fetch = geminiAnswers(goodGenerate);
    const res = await post(generate, { form });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, result: goodGenerate });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain("test-key");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
  });

  it("retries once when the JSON is invalid", async () => {
    const fetch = geminiAnswers("{not json", goodGenerate);
    const res = await post(generate, { form });
    expect(res.status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("retries once when the JSON has the wrong shape", async () => {
    const fetch = geminiAnswers({ headlines: ["only one"] }, goodGenerate);
    expect((await post(generate, { form })).status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("gives up after two invalid answers and shows no AI text", async () => {
    const fetch = geminiAnswers("{not json", "still not json");
    const res = await post(generate, { form });
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body).toMatchObject({ ok: false, error: "bad_output" });
    expect(body.result).toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("rejects an invented price, even after a retry", async () => {
    const invented = { ...goodGenerate, captions: ["ត្រឹមតែ $0.99 ថ្ងៃនេះ!", "b", "c"] };
    const fetch = geminiAnswers(invented, invented);
    const res = await post(generate, { form });
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error).toBe("invented");
    expect(JSON.stringify(body)).not.toContain("0.99");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("uses the second answer if it has no invented numbers", async () => {
    const invented = { ...goodGenerate, description: "បញ្ចុះតម្លៃ 50%" };
    const fetch = geminiAnswers(invented, goodGenerate);
    const res = await post(generate, { form });
    expect(res.status).toBe(200);
    const retryBody = JSON.parse((fetch.mock.calls[1] as unknown as [string, RequestInit])[1].body as string);
    expect(JSON.stringify(retryBody)).toContain("NO prices");
  });

  it("allows the owner's own price and phone in a caption", async () => {
    const own = { ...goodGenerate, captions: ["ត្រឹមតែ $1.50 (ធម្មតា $2) ចុះ 25%", "ទូរស័ព្ទ 012 345 678", "c"] };
    geminiAnswers(own);
    expect((await post(generate, { form })).status).toBe(200);
  });

  it("stops after the daily limit", async () => {
    vi.stubEnv("AI_DAILY_LIMIT", "2");
    geminiAnswers(goodGenerate);
    expect((await post(generate, { form })).status).toBe(200);
    expect((await post(generate, { form })).status).toBe(200);
    const res = await post(generate, { form });
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe("limit");
  });

  it("stops waiting after the time limit", async () => {
    vi.stubEnv("AI_TIMEOUT_MS", "50");
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) =>
      new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason))),
    ));
    const res = await post(generate, { form });
    expect(res.status).toBe(504);
    expect((await res.json()).error).toBe("timeout");
  });

  it("explains a key that Google refuses", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response('{"error":{"message":"API key not valid"}}', { status: 400 })));
    const res = await post(generate, { form });
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe("key_rejected");
  });
});

describe("/api/analyze", () => {
  const image = { mimeType: "image/jpeg", data: "A".repeat(200) };
  const good = { isProduct: true, productName: "កាហ្វេទឹកកក", description: "កាហ្វេត្រជាក់", details: "", headlines: ["a", "b", "c"] };

  it("sends the photo to Gemini and returns checked suggestions", async () => {
    const fetch = geminiAnswers(good);
    const res = await post(analyze, { shopType: "food", image });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, result: good });
    const sent = JSON.parse((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.contents[0].parts[0].inlineData).toEqual(image);
  });

  it("refuses a file that is not a photo", async () => {
    geminiAnswers(good);
    expect((await post(analyze, { shopType: "food", image: { ...image, mimeType: "application/pdf" } })).status).toBe(400);
    expect((await post(analyze, { shopType: "food", image: { ...image, data: "not base64!" } })).status).toBe(400);
  });

  it("rejects a price the AI read or made up", async () => {
    geminiAnswers({ ...good, details: "តម្លៃ 3000៛" });
    expect((await post(analyze, { shopType: "food", image })).status).toBe(422);
  });
});
