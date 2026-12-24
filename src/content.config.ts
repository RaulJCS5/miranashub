import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { createCatalogSchemas } from "./features/catalog/schemas";

export const collections = {
  dolls: defineCollection({
    loader: glob({
      base: "./src/content/dolls",
      pattern: "*.json",
      generateId: ({ entry }) => entry,
    }),
    schema: ({ image }) => createCatalogSchemas(image()).doll,
  }),
  collections: defineCollection({
    loader: glob({
      base: "./src/content/collections",
      pattern: "*.json",
      generateId: ({ entry }) => entry,
    }),
    schema: ({ image }) => createCatalogSchemas(image()).collection,
  }),
};
