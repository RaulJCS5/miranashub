import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4321";
const quickProfile = process.env.PLAYWRIGHT_PROFILE === "pr";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "list" : undefined,
  use: { baseURL, trace: "retain-on-failure" },
  projects: (["chromium", "firefox", "webkit"] as const).map((browserName) => ({
    name: browserName,
    use: { browserName },
    grepInvert: quickProfile
      ? browserName === "chromium"
        ? /@auditoria-completa\b/
        : /@auditoria-(?:rotas|completa)\b/
      : undefined,
  })),
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4321 --strictPort",
    url: baseURL,
    reuseExistingServer: false,
  },
});
