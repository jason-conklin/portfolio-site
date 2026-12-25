import { defineConfig, devices } from "@playwright/test";

const forPhones = /@phone|@all/;

// Tests run against the production build. `npm test` uses the Chrome that is already installed,
// `npm run test:browsers` the engines behind Firefox and Safari, which Playwright downloads.
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  use: { baseURL: "http://localhost:4174" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" }, grep: forPhones },
    { name: "firefox", use: devices["Desktop Firefox"] },
    {
      name: "firefox-phone",
      use: {
        browserName: "firefox",
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      },
      grep: forPhones,
    },
    // Without a graphics card WebKit draws slowly, so the long tests need more time.
    { name: "webkit", use: devices["Desktop Safari"], timeout: 90_000 },
    {
      name: "webkit-phone",
      use: devices["iPhone 14"],
      grep: forPhones,
      timeout: 90_000,
    },
  ],
  webServer: {
    command: "npm run build && npx vite preview --port 4174 --strictPort",
    url: "http://localhost:4174",
    timeout: 120_000,
  },
});
