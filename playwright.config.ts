import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  webServer: { command: "npm run dev", url: "http://localhost:3000/create", reuseExistingServer: true, timeout: 120_000 },
  use: {
    baseURL: "http://localhost:3000",
    viewport: { width: 360, height: 740 },
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
});
