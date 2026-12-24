import { z } from "zod";

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export function createCatalogSchemas<T extends z.ZodType>(imageSource: T) {
  const image = z.strictObject({
    src: imageSource,
    alt: text,
    caption: text.optional(),
  });
  const entry = z.strictObject({
    id: slug,
    slug,
    title: text,
    description: text,
    images: z.tuple([image]).rest(image),
    featured: z.boolean().default(false),
    order: z.number().int().nonnegative().default(100),
    status: z.enum(["draft", "published"]).default("draft"),
  });

  return {
    doll: entry.extend({
      collectionId: slug.optional(),
      materials: z.array(text).min(1).optional(),
      dimensions: text.optional(),
      details: z.array(text).min(1).optional(),
    }),
    collection: entry.extend({ seasonal: z.boolean().default(false) }),
  };
}
