import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  reporter: "list",
  use: {
    headless: true,
    launchOptions: { args: ["--no-proxy-server"] },
    viewport: { width: 1440, height: 1000 },
    trace: "retain-on-failure",
  },
});
