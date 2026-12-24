import { readFile } from "node:fs/promises";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";
import { parse } from "ultrahtml";
import { querySelectorAll } from "ultrahtml/selector";
import { readSiteOrigin } from "./src/lib/site-origin.mjs";

const variables = loadEnv(
  process.env.NODE_ENV ?? "production",
  process.cwd(),
  "MIRANAS_",
);
const site = readSiteOrigin(variables.MIRANAS_SITE_URL);
const outDir = "./dist/";

const sitemapIntegration = sitemap({
  async serialize(entry) {
    const { pathname } = new URL(entry.url);
    const file = new URL(
      `.${pathname}${pathname.endsWith("/") ? "index.html" : ""}`,
      new URL(outDir, import.meta.url),
    );
    const markup = parse(await readFile(file, "utf8"));
    const [robots] = querySelectorAll(markup, 'meta[name="robots"]');
    const directives = robots?.attributes.content?.split(/[,\s]+/);
    if (!directives?.includes("noindex")) return entry;
  },
});

export default defineConfig({
  output: "static",
  outDir,
  compressHTML: true,
  trailingSlash: "always",
  build: { format: "directory" },
  ...(site ? { site } : {}),
  integrations: site ? [sitemapIntegration] : [],
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
});
