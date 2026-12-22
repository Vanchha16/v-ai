import { expect, test } from "@playwright/test";

test("the home page is in Khmer, shows example posters and fits a phone", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("បង្កើតផ្ទាំងផ្សាយពាណិជ្ជកម្មពីរូបថតតែមួយ");
  for (const shop of ["food", "clothing", "cosmetics"]) await expect(page.getByTestId(`example-${shop}`).locator("canvas")).toBeVisible();
  await expect(page.getByText("ឧទាហរណ៍ (ហាងគំរូ មិនមែនហាងពិត)")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("both headers fit very narrow screens", async ({ page }) => {
  for (const width of [260, 320]) {
    await page.setViewportSize({ width, height: 700 });
    for (const url of ["/", "/?lang=en", "/create", "/create?lang=en"]) {
      await page.goto(url);
      await expect(page.getByTestId(url.startsWith("/create") ? "poster" : "home-lang")).toBeVisible();
      const over = await page.locator("header").evaluate((h) => h.scrollWidth - h.clientWidth);
      expect(over, `${url} at ${width}px`).toBeLessThanOrEqual(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${url} at ${width}px`).toBeLessThanOrEqual(width);
    }
  }
});

test("the start button opens the ad maker", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("home-start").first().click();
  await expect(page).toHaveURL(/\/create$/);
  await expect(page.getByTestId("poster")).toBeVisible();
  await expect(page.getByTestId("shop-food")).toHaveAttribute("aria-pressed", "true");
});

test("a shop card opens the ad maker for that shop, in the same language", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("home-lang").click();
  await expect(page).toHaveURL(/\?lang=en$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Make an ad from just one photo");
  await expect(page).toHaveTitle(/Make an ad from just one photo/);

  await page.getByTestId("home-shop-cosmetics").click();
  await expect(page).toHaveURL(/\/create\?shop=cosmetics&lang=en$/);
  await expect(page.getByTestId("shop-cosmetics")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("shop-cosmetics")).toHaveText("Cosmetics");

  // The name at the top goes back home, still in English.
  await page.getByTestId("home-link").click();
  await expect(page).toHaveURL(/\/\?lang=en$/);
});

test("an unknown shop or language in the link falls back to food and Khmer", async ({ page }) => {
  await page.goto("/create?shop=cars&lang=fr");
  await expect(page.getByTestId("shop-food")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("shop-food")).toHaveText("ម្ហូប ភេសជ្ជៈ");
});
