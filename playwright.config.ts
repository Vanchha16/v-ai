import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000/create",
    reuseExistingServer: true,
    timeout: 120_000,
    // Placeholders so the AI buttons are on. The tests answer for the AI routes, so Gemini is never called.
    // If you run your own dev server, its .env.local is used instead.
    env: { GEMINI_API_KEY: "e2e-placeholder-not-a-key", ACCESS_CODE: "e2e-access-code" },
  },
  use: {
    baseURL: "http://localhost:3000",
    viewport: { width: 360, height: 740 },
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
});
