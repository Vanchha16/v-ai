import { expect, test } from "@playwright/test";

const form = { shopType: "food", productName: "កាហ្វេ", price: "1.50", phone: "012 345 678" };

test("the AI never answers without the right access code", async ({ request }) => {
  for (const path of ["/api/generate", "/api/analyze"]) {
    const res = await request.post(path, { data: { form }, headers: { "x-access-code": "wrong-code" } });
    // 503 when the server has no key or access code yet, 401 when the code is wrong.
    expect([401, 503]).toContain(res.status());
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.result).toBeUndefined();
    expect(body.message.km.length).toBeGreaterThan(0);
    expect(body.message.en.length).toBeGreaterThan(0);
  }
});

test("the screen says so when the AI is not set up", async ({ page, request }) => {
  const res = await request.post("/api/generate", { data: { form } });
  const { error } = await res.json();
  await page.goto("/create");
  await expect(page.getByTestId("poster")).toBeVisible();
  if (error === "no_key") {
    await expect(page.getByTestId("ai-problem")).toContainText("GEMINI_API_KEY");
  } else if (error === "no_access_setup") {
    await expect(page.getByTestId("ai-problem")).toContainText("ACCESS_CODE");
  } else {
    await expect(page.getByTestId("ai-problem")).toHaveCount(0);
  }
});
