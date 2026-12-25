import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import astro from "eslint-plugin-astro";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  {
    ignores: [
      "dist/**",
      ".astro/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "MiranasHub-Starter/**",
      ".github/modernize/.runtime/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    files: [
      "public/theme.js",
      "public/mobile-navigation.js",
      "public/contact-form.js",
    ],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["**/*.{astro,ts,mjs}"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
);
