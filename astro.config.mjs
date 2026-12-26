import { readFile, writeFile } from "node:fs/promises";
import { defineConfig, envField } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";
import { parse } from "ultrahtml";
import { querySelectorAll } from "ultrahtml/selector";
import { resolveSiteOrigin } from "./src/lib/site-origin.mjs";

const variables = loadEnv(process.env.NODE_ENV ?? "production", process.cwd(), [
  "MIRANAS_",
  "PUBLIC_TURNSTILE_SITE_KEY",
]);
const site = resolveSiteOrigin({
  siteUrl: variables.MIRANAS_SITE_URL,
  workers: process.env.WORKERS_CI,
  workersBranch: process.env.WORKERS_CI_BRANCH,
  pages: process.env.CF_PAGES,
  branch: process.env.CF_PAGES_BRANCH,
});
const outDir = "./dist/";

if (site && process.env.WORKERS_CI === "1") {
  if (!variables.PUBLIC_TURNSTILE_SITE_KEY?.trim()) {
    console.warn(
      "PUBLIC_TURNSTILE_SITE_KEY em falta. O envio pelo formulário ficará indisponível.",
    );
  } else if (!variables.MIRANAS_PRIVACY_CONTROLLER?.trim()) {
    throw new Error(
      "MIRANAS_PRIVACY_CONTROLLER deve identificar o responsável pelo tratamento quando PUBLIC_TURNSTILE_SITE_KEY está definida no build de produção.",
    );
  }
}

/** @type {import("astro").AstroIntegration} */
const previewHeaders = {
  name: "miranas-preview-headers",
  hooks: {
    async "astro:build:done"({ dir }) {
      const file = new URL("_headers", dir);
      const headers = await readFile(file, "utf8");
      const preview = headers.replace(
        /^\/\*\r?\n/,
        "/*\n  X-Robots-Tag: noindex\n",
      );
      if (preview === headers)
        throw new Error("Falta a regra global em public/_headers.");
      await writeFile(file, preview);
    },
  },
};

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
  build: { format: "directory", inlineStylesheets: "never" },
  ...(site ? { site } : {}),
  integrations: site ? [sitemapIntegration] : [previewHeaders],
  env: {
    schema: {
      PUBLIC_TURNSTILE_SITE_KEY: envField.string({
        context: "server",
        access: "public",
        optional: true,
      }),
      MIRANAS_PRIVACY_CONTROLLER: envField.string({
        context: "server",
        access: "public",
        optional: true,
      }),
    },
  },
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
});
