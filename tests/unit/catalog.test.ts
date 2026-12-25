import { describe, expect, it } from "vitest";
import { z } from "zod";
import { prepareCatalog } from "../../src/features/catalog/domain";
import { createCatalogSchemas } from "../../src/features/catalog/schemas";
import {
  officialSiteOrigin,
  readSiteOrigin,
  resolveSiteOrigin,
} from "../../src/lib/site-origin.mjs";

const { doll, collection } = createCatalogSchemas(z.string().min(1));

const data = {
  id: "miranas-boneca",
  slug: "boneca",
  title: "Boneca",
  description: "Boneca de tecido.",
  images: [{ src: "boneca.webp", alt: "Boneca com roupa de tecido." }],
};

describe("validação de conteúdo", () => {
  it("começa em rascunho e preserva o ID e slug separados", () => {
    expect(doll.parse(data)).toMatchObject({
      id: "miranas-boneca",
      slug: "boneca",
      status: "draft",
      featured: false,
    });
  });

  it.each([
    { slug: "Espaço" },
    { images: [] },
    { images: [{ src: "x.webp", alt: " " }] },
    { materials: [] },
    { order: -1 },
    { price: 99 },
  ])("rejeita entrada inválida (%j)", (change) => {
    expect(doll.safeParse({ ...data, ...change }).success).toBe(false);
  });

  it("permite uma coleção sazonal, com falso por omissão", () => {
    expect(collection.parse(data).seasonal).toBe(false);
    expect(collection.parse({ ...data, seasonal: true }).seasonal).toBe(true);
  });
});

describe("catálogo público", () => {
  const makeDoll = (change: Partial<z.input<typeof doll>> = {}) =>
    doll.parse({ ...data, status: "published", ...change });
  const holiday = collection.parse({
    ...data,
    id: "miranas-natal",
    slug: "natal",
    seasonal: true,
    status: "published",
  });

  it("ordena as bonecas, exclui rascunhos e esconde coleções sem peças", () => {
    const dolls = [
      makeDoll({ slug: "outra", id: "outra", order: 20 }),
      makeDoll({ order: 10, collectionId: holiday.id }),
      makeDoll({
        id: "oculta",
        slug: "oculta",
        status: "draft",
        featured: true,
        collectionId: holiday.id,
      }),
    ];
    const empty = { ...holiday, id: "vazia", slug: "vazia" };

    const catalog = prepareCatalog(dolls, [holiday, empty]);
    expect(catalog.dolls.map(({ slug }) => slug)).toEqual(["boneca", "outra"]);
    expect(catalog.collections).toEqual([holiday]);
    expect(catalog.collectionsById.get(holiday.id)).toBe(holiday);
    expect(catalog.collectionsById.has(empty.id)).toBe(false);
    expect(catalog.dollsByCollection.get(holiday.id)).toEqual([dolls[1]]);
    expect(catalog.seasonalCollections).toEqual([holiday]);
    expect(catalog.featuredDoll).toBe(dolls[1]);
    expect(dolls[0].slug).toBe("outra");
  });

  it("seleciona a primeira boneca em destaque pela ordem pública e aceita um catálogo vazio", () => {
    const first = makeDoll({ order: 5 });
    const second = makeDoll({
      slug: "azul",
      id: "azul",
      order: 10,
      featured: true,
    });
    const third = makeDoll({
      slug: "rosa",
      id: "rosa",
      order: 20,
      featured: true,
    });

    expect(prepareCatalog([third, first, second], []).featuredDoll).toBe(
      second,
    );
    expect(prepareCatalog([], []).featuredDoll).toBeUndefined();
  });

  it("rejeita IDs e slugs duplicados", () => {
    expect(() =>
      prepareCatalog([makeDoll(), makeDoll({ slug: "outra" })], []),
    ).toThrow(/ID repetido/);
    expect(() =>
      prepareCatalog([makeDoll(), makeDoll({ id: "outra" })], []),
    ).toThrow(/slug repetido/);
  });

  it("rejeita referências desconhecidas e coleções em rascunho associadas a peças publicadas", () => {
    const dolls = [makeDoll({ collectionId: holiday.id })];
    expect(() => prepareCatalog(dolls, [])).toThrow(/desconhecida/);
    expect(() =>
      prepareCatalog(dolls, [{ ...holiday, status: "draft" }]),
    ).toThrow(/rascunho/);
  });
});

describe("origem canónica", () => {
  it("aceita origem HTTPS opcional", () => {
    expect(readSiteOrigin("")).toBeUndefined();
    expect(readSiteOrigin("https://exemplo.invalid/")).toBe(
      "https://exemplo.invalid",
    );
  });

  it.each([
    "http://exemplo.invalid",
    "https://exemplo.invalid/caminho",
    "https://exemplo.invalid/?preview",
    "https://user@exemplo.invalid",
  ])("rejeita %s", (value) => {
    expect(() => readSiteOrigin(value)).toThrow(/origem HTTPS/);
  });
});

describe("origem de publicação na Cloudflare Pages", () => {
  it("ativa a origem oficial quando é confirmada num build da main", () => {
    expect(
      resolveSiteOrigin({
        pages: "1",
        branch: "main",
        siteUrl: officialSiteOrigin,
      }),
    ).toBe(officialSiteOrigin);
  });

  it("mantém os previews sem origem mesmo quando recebem a variável de produção", () => {
    expect(
      resolveSiteOrigin({
        pages: "1",
        branch: "develop",
        siteUrl: officialSiteOrigin,
      }),
    ).toBeUndefined();
  });

  it("exige a origem oficial em produção e rejeita outro domínio", () => {
    expect(() => resolveSiteOrigin({ pages: "1", branch: "main" })).toThrow(
      /MIRANAS_SITE_URL/,
    );
    expect(() =>
      resolveSiteOrigin({
        pages: "1",
        branch: "main",
        siteUrl: "https://example.invalid",
      }),
    ).toThrow(/MIRANAS_SITE_URL/);
  });

  it("exige a identificação da branch em Pages", () => {
    expect(() =>
      resolveSiteOrigin({ pages: "1", siteUrl: officialSiteOrigin }),
    ).toThrow(/CF_PAGES_BRANCH/);
  });

  it("permite builds locais com a origem oficial ou sem indexação", () => {
    expect(resolveSiteOrigin({})).toBeUndefined();
    expect(resolveSiteOrigin({ siteUrl: officialSiteOrigin })).toBe(
      officialSiteOrigin,
    );
  });
});

describe("origem de publicação no Workers Builds", () => {
  it("usa a origem oficial na main sem configuração no painel", () => {
    expect(resolveSiteOrigin({ workers: "1", workersBranch: "main" })).toBe(
      officialSiteOrigin,
    );
  });

  it.each(["feat/contact-and-social-integration", undefined])(
    "mantém o build fora do índice para a branch %s",
    (workersBranch) => {
      expect(
        resolveSiteOrigin({
          workers: "1",
          workersBranch,
          siteUrl: officialSiteOrigin,
        }),
      ).toBeUndefined();
    },
  );
});
