import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";
import { readSiteOrigin } from "./src/lib/site-origin.mjs";

const variables = loadEnv(
  process.env.NODE_ENV ?? "production",
  process.cwd(),
  "MIRANAS_",
);
const site = readSiteOrigin(variables.MIRANAS_SITE_URL);

export default defineConfig({
  output: "static",
  compressHTML: true,
  trailingSlash: "always",
  build: { format: "directory" },
  ...(site ? { site } : {}),
  integrations: site ? [sitemap()] : [],
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
});
