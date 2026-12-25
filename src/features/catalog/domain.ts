interface Entry {
  id: string;
  slug: string;
  order: number;
  status: "draft" | "published";
}

interface DollEntry extends Entry {
  collectionId?: string;
  featured: boolean;
}

interface CollectionEntry extends Entry {
  seasonal: boolean;
}

function indexEntries(entries: Entry[], label: string) {
  const ids = new Map<string, Entry>();
  const slugs = new Set<string>();

  for (const entry of entries) {
    if (ids.has(entry.id))
      throw new Error(`${label}: ID repetido (${entry.id}).`);
    if (slugs.has(entry.slug))
      throw new Error(`${label}: slug repetido (${entry.slug}).`);
    ids.set(entry.id, entry);
    slugs.add(entry.slug);
  }

  return ids;
}

function published<T extends Entry>(entries: T[]) {
  return entries
    .filter((entry) => entry.status === "published")
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug, "pt-PT"));
}

export function prepareCatalog<T extends DollEntry, C extends CollectionEntry>(
  dolls: T[],
  collections: C[],
) {
  indexEntries(dolls, "Bonecas");
  const collectionIds = indexEntries(collections, "Coleções");

  for (const doll of dolls) {
    if (!doll.collectionId) continue;
    const collection = collectionIds.get(doll.collectionId);
    if (!collection)
      throw new Error(`Coleção desconhecida da boneca ${doll.slug}.`);
    if (doll.status === "published" && collection.status !== "published") {
      throw new Error(
        `A boneca ${doll.slug} aponta para uma coleção em rascunho.`,
      );
    }
  }

  const publicDolls = published(dolls);
  const dollsByCollection = new Map<string, T[]>();
  for (const doll of publicDolls) {
    if (!doll.collectionId) continue;
    const members = dollsByCollection.get(doll.collectionId);
    if (members) members.push(doll);
    else dollsByCollection.set(doll.collectionId, [doll]);
  }
  const publicCollections = published(collections).filter(({ id }) =>
    dollsByCollection.has(id),
  );

  return {
    dolls: publicDolls,
    collections: publicCollections,
    collectionsById: new Map(
      publicCollections.map((entry) => [entry.id, entry]),
    ),
    dollsByCollection,
    featuredDoll:
      publicDolls.find(({ featured }) => featured) ?? publicDolls[0],
    seasonalCollections: publicCollections.filter(({ seasonal }) => seasonal),
  };
}
