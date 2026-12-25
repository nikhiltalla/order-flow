import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.js",
  workers: 1,
  timeout: 35000,
  use: {
    baseURL: process.env.BASE_URL || "http://127.0.0.1:5283",
    channel: process.env.CHROME_CHANNEL || undefined,
    reducedMotion: "reduce",
    actionTimeout: 6000,
    screenshot: "only-on-failure",
  },
});
