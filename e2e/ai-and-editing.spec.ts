import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

/**
 * These tests answer for /api/analyze and /api/generate themselves, so no real AI is called.
 * The app code is the same as with real AI: it only shows what the routes return.
 */
const photo = path.join(__dirname, "fixtures/photo.jpg");

const analysis = {
  isProduct: true,
  productName: "អាវយឺតពណ៌ស",
  description: "សាច់ក្រណាត់ទន់ ស្រួលពាក់",
  details: "ពណ៌ស",
  headlines: ["ស្លៀកស្រួល រាល់ថ្ងៃ", "ស្អាតសាមញ្ញ", "អាវថ្មី មកដល់ហើយ"],
};
const written = {
  headlines: ["ស្អាតគ្រប់ពេល", "ទន់ស្រួលពាក់", "ម៉ូដថ្មី"],
  description: "អាវយឺតកប្បាស ទន់ ស្រួលពាក់",
  captions: ["អាវថ្មីមកដល់ហើយ! 👕 #ម៉ូដ", "ស្លៀកស្រួល ស្អាតរាល់ថ្ងៃ ✨ #ភ្នំពេញ", "អាវយឺតកប្បាស ពាក់បានគ្រប់ពេល #អាវយឺត"],
};

async function open(page: Page) {
  await page.goto("/create");
  await expect(page.getByTestId("poster")).toBeVisible();
  test.skip(await page.getByTestId("ai-problem").isVisible(), "The dev server has no AI key or access code.");
}

test("AI suggestions fill the form only when the owner presses Use, and captions copy with the form's price", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const sent: { path: string; code: string | null; body: Record<string, unknown> }[] = [];
  for (const [route, result] of [["/api/analyze", analysis], ["/api/generate", written]] as const) {
    await page.route(`**${route}`, async (r) => {
      sent.push({ path: route, code: r.request().headers()["x-access-code"] ?? null, body: r.request().postDataJSON() });
      await r.fulfill({ json: { ok: true, result } });
    });
  }
  await open(page);
  await page.getByTestId("shop-clothing").click();
  await page.getByTestId("photo").setInputFiles(photo);
  await page.getByTestId("next").click();

  // No access code yet: nothing is sent.
  await page.getByTestId("access-code").fill("");
  await page.getByTestId("ai-analyze").click();
  await expect(page.getByTestId("ai-error")).toContainText("លេខកូដ");
  expect(sent).toEqual([]);

  await page.getByTestId("access-code").fill("my-code");
  await page.getByTestId("ai-analyze").click();
  await expect(page.getByTestId("ai-suggestions")).toBeVisible();
  expect(sent[0].code).toBe("my-code");
  expect((sent[0].body.image as { mimeType: string }).mimeType).toBe("image/jpeg");
  // Suggestions are not used until the owner presses Use.
  await expect(page.getByTestId("productName")).toHaveValue("អាវយឺតកប្បាស");
  await page.getByTestId("use-a-productName").click();
  await expect(page.getByTestId("productName")).toHaveValue(analysis.productName);

  await page.getByTestId("price").fill("8.5");
  await page.getByTestId("originalPrice").fill("10");
  await page.getByTestId("ai-generate").click();
  await expect(page.getByTestId("caption-0")).toBeVisible();
  const caption = await page.getByTestId("caption-0").innerText();
  expect(caption).toContain(written.captions[0]);
  expect(caption).toContain("$8.50");
  expect(caption).toContain("$10.00");
  expect(caption).toContain("098 765 432");

  await page.getByTestId("copy-0").click();
  await expect(page.getByTestId("copy-0")).toContainText("បានចម្លង");
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, "")).toBe(caption.replace(/\r/g, ""));

  await page.getByTestId("use-g-headline-1").click();
  await expect(page.getByTestId("headline")).toHaveValue(written.headlines[1]);
});

test("an AI error is shown in words, and no AI text appears", async ({ page }) => {
  await page.route("**/api/generate", (r) =>
    r.fulfill({ status: 503, json: { ok: false, error: "busy", message: { km: "", en: "" } } }),
  );
  await open(page);
  await page.getByTestId("next").click();
  await page.getByTestId("access-code").fill("my-code");
  await page.getByTestId("ai-generate").click();
  await expect(page.getByTestId("ai-error")).toHaveText("AI រវល់ពេក។ សូមរង់ចាំបន្តិច ហើយព្យាយាមម្តងទៀត។");
  await expect(page.getByTestId("ai-written")).toHaveCount(0);
});

test("a text block can be moved and resized, and undo puts it back", async ({ page }) => {
  await page.goto("/create");
  const poster = page.getByTestId("poster");
  await expect(poster).toBeVisible();
  await page.getByTestId("next").click();
  await page.getByTestId("next").click();
  await page.waitForTimeout(300);
  const before = await poster.screenshot();

  await page.getByTestId("part-businessName").click();
  for (let i = 0; i < 3; i++) await page.getByTestId("moveUp").click();
  await page.getByTestId("bigger").click();
  await page.getByTestId("part-businessName").click(); // done: hide the selection frame
  await page.waitForTimeout(300);
  expect(Buffer.compare(await poster.screenshot(), before)).not.toBe(0);

  // Three quick moves are one step, the size change is another.
  await page.getByTestId("undo").click();
  await page.getByTestId("undo").click();
  await page.waitForTimeout(300);
  expect(Buffer.compare(await poster.screenshot(), before)).toBe(0);
});

test("undo brings back typed text", async ({ page }) => {
  await page.goto("/create");
  await expect(page.getByTestId("poster")).toBeVisible();
  await expect(page.getByTestId("undo")).toBeDisabled();
  await page.getByTestId("next").click();
  await page.getByTestId("productName").fill("ថ្មី");
  await page.getByTestId("undo").click();
  await expect(page.getByTestId("productName")).toHaveValue("កាហ្វេទឹកដោះគោទឹកកក");
});
