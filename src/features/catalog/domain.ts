interface Entry {
  id: string;
  slug: string;
  order: number;
  status: "draft" | "published";
}

interface DollEntry extends Entry {
  collectionId?: string;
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

export function prepareCatalog<T extends DollEntry, C extends Entry>(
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
  const populatedIds = new Set(publicDolls.map((doll) => doll.collectionId));

  return {
    dolls: publicDolls,
    collections: published(collections).filter((entry) =>
      populatedIds.has(entry.id),
    ),
  };
}
