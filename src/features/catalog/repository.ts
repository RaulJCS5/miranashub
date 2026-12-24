import { getCollection, type CollectionEntry } from "astro:content";
import { prepareCatalog } from "./domain";

export type Doll = CollectionEntry<"dolls">["data"];
export type DollCollection = CollectionEntry<"collections">["data"];

export async function getCatalog() {
  const [dolls, collections] = await Promise.all([
    getCollection("dolls"),
    getCollection("collections"),
  ]);
  return prepareCatalog(
    dolls.map(({ data }) => data),
    collections.map(({ data }) => data),
  );
}
