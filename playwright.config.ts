import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  timeout: 60000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4173",
    viewport: { width: 1200, height: 760 },
    channel: process.platform === "win32" ? "msedge" : undefined,
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    env: { DEFENDERS_TEST_DIR: process.cwd() + "/test-results/reports" },
    command: "npm run preview -- --host 127.0.0.1 --strictPort",
    url: "http://127.0.0.1:4173",
  },
});
