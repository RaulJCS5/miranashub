import { readFile, readdir } from "node:fs/promises";

/** @typedef {{ src: string, alt: string }} Photo */
/** @typedef {{ id: string, slug: string, title: string, status?: string, order?: number, images: Photo[], collectionId?: string, seasonal?: boolean }} Entry */

async function readEntries(folder) {
  const directory = new URL(`../src/content/${folder}/`, import.meta.url);
  const names = await readdir(directory);
  return Promise.all(
    names
      .filter((name) => name.endsWith(".json"))
      .map(async (name) => {
        const file = new URL(name, directory);
        return {
          file,
          data: /** @type {Entry} */ (JSON.parse(await readFile(file, "utf8"))),
        };
      }),
  );
}

export async function contentFixture() {
  const dolls = await readEntries("dolls");
  const collections = await readEntries("collections");
  /** @param {{data: Entry}[]} entries */
  const published = (entries) =>
    entries
      .map(({ data }) => data)
      .filter((entry) => entry.status === "published")
      .sort(
        (a, b) =>
          (a.order ?? 100) - (b.order ?? 100) ||
          a.slug.localeCompare(b.slug, "pt-PT"),
      );

  const publicDolls = published(dolls);
  const publicCollections = published(collections).filter((collection) =>
    publicDolls.some((doll) => doll.collectionId === collection.id),
  );

  return { dolls, collections, publicDolls, publicCollections };
}

export const editorialRoutes = [
  "/",
  "/bonecas/",
  "/colecoes/",
  "/epocas-especiais/",
  "/a-nossa-historia/",
  "/processo/",
  "/contacta-nos/",
  "/privacidade/",
];
