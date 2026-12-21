import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

const photo = path.join(__dirname, "fixtures/photo.jpg");

test("a phone user can make and download a poster", async ({ page }) => {
  const outside: string[] = [];
  page.on("request", (r) => {
    if (!/^(blob:|data:|http:\/\/localhost)/.test(r.url())) outside.push(r.url());
  });
  await page.goto("/create");
  await expect(page.getByTestId("poster")).toBeVisible();
  await page.getByTestId("shop-clothing").click();
  await page.getByTestId("photo").setInputFiles(photo);
  await page.getByTestId("next").click();
  await page.getByTestId("productName").fill("អាវយឺតកប្បាស");
  await page.getByTestId("price").fill("៨.៥");
  await page.getByTestId("originalPrice").fill("10");
  await page.getByTestId("next").click();
  for (const [size, height] of [["portrait", 1350], ["story", 1920]] as const) {
    await page.getByTestId(`size-${size}`).click();
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByTestId("download-phone").click()]);
    const png = readFileSync(await file.path());
    expect(png.readUInt32BE(16)).toBe(1080);
    expect(png.readUInt32BE(20)).toBe(height);
  }
  expect(outside, "nothing is sent to another server").toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("it stops a download that has no real photo", async ({ page }) => {
  await page.goto("/create");
  await page.getByTestId("next").click();
  await page.getByTestId("next").click();
  await page.getByTestId("download-phone").click();
  await expect(page.getByText("សូមដាក់រូបថតរបស់អ្នក មុនទាញយក។")).toBeVisible();
});

test("it explains a file that is not a photo", async ({ page }) => {
  await page.goto("/create");
  await page.getByTestId("photo").setInputFiles({ name: "fake.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") });
  await expect(page.getByText(/មិនអាចបើករូបនេះបានទេ/)).toBeVisible();
});
