import { defineConfig } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 4321);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PLAYWRIGHT_PORT deve ser uma porta entre 1 e 65535.");
}
const baseURL = `http://127.0.0.1:${port}`;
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
    command: `npm run preview -- --host 127.0.0.1 --port ${port} --ignore-lock`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
