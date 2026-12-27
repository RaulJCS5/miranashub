import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { ELEMENT_NODE, TEXT_NODE, parse, walkSync } from "ultrahtml";
import { querySelectorAll } from "ultrahtml/selector";
import { unstable_readConfig } from "wrangler";
import { collectionPath, dollPath } from "../../src/features/catalog/paths.ts";
import {
  contactEmail,
  contactEndpoint,
  contactForDoll,
  contactPath,
  privacyPath,
} from "../../src/lib/contact.ts";
import { socialLinks } from "../../src/lib/social.ts";
import { officialSiteOrigin } from "../../src/lib/site-origin.mjs";
import { contentFixture, editorialRoutes } from "../content-fixtures.mjs";

const dist = new URL("../../dist/", import.meta.url);
const { dolls, collections, publicDolls, publicCollections } =
  await contentFixture();

const pageFile = (route) =>
  route.endsWith("/") ? `${route.slice(1)}index.html` : route.slice(1);
const document = async (route) =>
  parse(await readFile(new URL(pageFile(route), dist), "utf8"));
const attributes = (tree, selector, name) =>
  querySelectorAll(tree, selector).map((node) => node.attributes[name]);

const routes = [
  ...editorialRoutes,
  ...publicDolls.map((doll) => dollPath(doll.slug)),
  ...publicCollections.map((collection) => collectionPath(collection.slug)),
  "/404.html",
];

test("as fotografias declaradas existem, respeitam a grafia do ficheiro e são reutilizadas nas fichas", async () => {
  const used = new Set();
  for (const { file, data } of [...dolls, ...collections]) {
    for (const photo of data.images) {
      const image = new URL(photo.src, file);
      assert.ok((await stat(image)).isFile(), image.pathname);
      assert.ok(
        (await readdir(new URL("./", image))).includes(
          decodeURIComponent(image.pathname.split("/").at(-1)),
        ),
        image.pathname,
      );
      used.add(image.href);
    }
  }

  const assets = new URL("../../src/assets/dolls/", import.meta.url);
  for (const entry of await readdir(assets, { withFileTypes: true })) {
    if (entry.isFile() && /\.(?:webp|png|jpe?g|avif)$/i.test(entry.name)) {
      assert.ok(
        used.has(new URL(entry.name, assets).href),
        `Fotografia sem ficha nem coleção: ${entry.name}`,
      );
    }
  }

  for (const doll of publicDolls) {
    const tree = await document(dollPath(doll.slug));
    assert.deepEqual(
      attributes(tree, ".doll-gallery img", "alt"),
      doll.images.map(({ alt }) => alt),
      doll.slug,
    );
  }
});

test("todas as bonecas são apresentadas na montra e nas respetivas coleções", async () => {
  const links = (tree) => attributes(tree, ".catalog-card a", "href");
  assert.deepEqual(
    links(await document("/bonecas/")),
    publicDolls.map(({ slug }) => dollPath(slug)),
  );
  assert.deepEqual(
    links(await document("/colecoes/")),
    publicCollections.map(({ slug }) => collectionPath(slug)),
  );
  assert.deepEqual(
    links(await document("/epocas-especiais/")),
    publicCollections
      .filter(({ seasonal }) => seasonal)
      .map(({ slug }) => collectionPath(slug)),
  );

  for (const collection of publicCollections) {
    const members = publicDolls.filter(
      ({ collectionId }) => collectionId === collection.id,
    );
    const tree = await document(collectionPath(collection.slug));
    assert.deepEqual(
      links(tree),
      members.map(({ slug }) => dollPath(slug)),
      collection.slug,
    );
    const blocks = [];
    walkSync(tree, (node) => {
      if (node.type !== ELEMENT_NODE) return;
      const classes = node.attributes.class?.split(/\s+/) ?? [];
      if (classes.includes("catalog-grid")) blocks.push("catalog-grid");
      if (classes.includes("collection-gallery"))
        blocks.push("collection-gallery");
    });
    assert.equal(blocks[0], "catalog-grid", collection.slug);
    const memberCovers = new Set(
      dolls
        .filter(({ data }) => members.includes(data))
        .map(({ file, data }) => new URL(data.images[0].src, file).href),
    );
    const collectionFile = collections.find(
      ({ data }) => data === collection,
    ).file;
    const expectedGallery = collection.images.filter(
      ({ src }) => !memberCovers.has(new URL(src, collectionFile).href),
    );
    assert.deepEqual(
      attributes(tree, ".collection-gallery img", "alt"),
      expectedGallery.map(({ alt }) => alt),
      collection.slug,
    );
  }
});

test("a abertura liga a montra, apresenta a seleção e mantém as bonecas de Natal acessíveis", async () => {
  const home = await document("/");
  const links = (selector) => attributes(home, selector, "href");
  assert.ok(links(".hero a").includes("/bonecas/"));
  assert.ok(links(".hero a").includes("/colecoes/"));
  const knownDolls = new Set(publicDolls.map(({ slug }) => dollPath(slug)));
  const selection = links(".home-creations .card-link");
  assert.ok(selection.every((href) => knownDolls.has(href)));
  assert.equal(new Set(selection).size, selection.length);
  assert.equal(
    querySelectorAll(home, ".home-creations h3").length,
    selection.length,
  );

  const season = publicCollections.find(({ seasonal }) => seasonal);
  const expected = publicDolls.filter(
    ({ collectionId }) => season && collectionId === season.id,
  );
  assert.deepEqual(
    links(".season-band .card-link"),
    expected.map(({ slug }) => dollPath(slug)),
  );
  assert.equal(
    attributes(home, ".hero img[fetchpriority]", "fetchpriority").length,
    Number(Boolean(publicDolls.length)),
  );
  for (const section of [".home-creations", ".season-band"]) {
    assert.ok(
      attributes(home, `${section} img`, "loading").every(
        (loading) => loading === "lazy",
      ),
    );
  }
});

test("cada ficha permite abrir as fotografias e encontrar os contactos", async () => {
  for (const { slug, images } of publicDolls) {
    const route = dollPath(slug);
    const tree = await document(route);
    const photos = attributes(tree, ".doll-gallery .photo-enlarge", "href");
    assert.equal(photos.length, images.length, route);
    assert.ok(
      photos.every(
        (photo) => photo.startsWith("/_astro/") && photo.endsWith(".webp"),
      ),
      route,
    );
    const [action] = attributes(tree, ".doll-intro .action", "href");
    assert.equal(action?.replaceAll("&amp;", "&"), contactForDoll(slug), route);
  }
});

test("o formulário e o rodapé usam as ligações públicas configuradas", async () => {
  const contacts = await document(contactPath);
  assert.deepEqual(attributes(contacts, "main form", "action"), [
    contactEndpoint,
  ]);
  assert.deepEqual(attributes(contacts, "main form", "method"), ["post"]);
  for (const tag of ["fieldset", "input", "select", "textarea"]) {
    assert.equal(querySelectorAll(contacts, `main ${tag}[disabled]`).length, 0);
    assert.equal(querySelectorAll(contacts, `main ${tag}[readonly]`).length, 0);
  }
  const controller = process.env.MIRANAS_PRIVACY_CONTROLLER?.trim();
  if (process.env.PUBLIC_TURNSTILE_SITE_KEY !== undefined) {
    assert.deepEqual(attributes(contacts, "main form", "data-site-key"), [
      controller ? process.env.PUBLIC_TURNSTILE_SITE_KEY.trim() : "",
    ]);
  }
  assert.equal(
    querySelectorAll(contacts, 'main button[type="submit"][disabled]').length,
    1,
  );
  assert.deepEqual(attributes(contacts, 'main a[href^="mailto:"]', "href"), [
    `mailto:${contactEmail}`,
  ]);
  assert.deepEqual(attributes(contacts, ".contact-privacy a", "href"), [
    privacyPath,
  ]);
  if (controller) {
    const [paragraph] = querySelectorAll(
      await document(privacyPath),
      ".privacy-copy p",
    );
    assert.ok(paragraph, "Falta o parágrafo de identificação do responsável.");
    const text = paragraph.children
      .filter((node) => node.type === TEXT_NODE)
      .map((node) => node.value)
      .join("")
      .trim();
    assert.match(
      text,
      /^.+ é responsável pelo tratamento dos dados de contacto da Miranas\./su,
    );
  }
  const enabled = socialLinks.filter(({ enabled }) => enabled);
  for (const route of routes) {
    const tree = await document(route);
    const links = querySelectorAll(tree, ".footer-social a");
    assert.deepEqual(
      links.map(({ attributes }) => attributes.href),
      enabled.map(({ href }) => href),
      route,
    );
    for (const [index, { attributes }] of links.entries()) {
      assert.equal(attributes.target, "_blank");
      assert.deepEqual(attributes.rel?.split(" ").sort(), [
        "noopener",
        "noreferrer",
      ]);
      assert.ok(attributes["aria-label"]);
      assert.equal(
        attributes["data-temporary"],
        enabled[index].temporary ? "true" : undefined,
      );
      if (enabled[index].temporary)
        assert.match(attributes["aria-label"], /temporária/);
    }
  }
});

test("o output estático contém todas as páginas, ligações e imagens responsivas", async () => {
  const files = await readdir(dist, { recursive: true });
  const html = files.filter((file) => file.endsWith(".html")).sort();
  assert.deepEqual(html, routes.map(pageFile).sort());
  const checked = new Set();
  const titles = new Set();

  for (const route of routes) {
    const tree = await document(route);
    assert.deepEqual(attributes(tree, "html", "lang"), ["pt-PT"], route);
    assert.equal(querySelectorAll(tree, "main h1").length, 1, route);
    assert.equal(
      querySelectorAll(tree, 'a[href="#conteudo"]').length,
      1,
      route,
    );
    const [title] = querySelectorAll(tree, "title");
    const titleText = title?.children[0]?.value;
    assert.ok(titleText && !titles.has(titleText), route);
    titles.add(titleText);
    assert.ok(
      attributes(tree, 'meta[name="description"]', "content")[0],
      route,
    );
    const social = attributes(tree, 'meta[property="og:image"]', "content");
    if (social.length) {
      assert.ok(
        attributes(tree, 'meta[property="og:image:alt"]', "content")[0],
        route,
      );
      for (const dimension of ["width", "height"]) {
        const [value] = attributes(
          tree,
          `meta[property="og:image:${dimension}"]`,
          "content",
        );
        assert.ok(Number(value) > 0, route);
      }
    }
    for (const img of querySelectorAll(tree, "img")) {
      const { alt, width, height } = img.attributes;
      assert.ok(
        alt !== undefined && Number(width) > 0 && Number(height) > 0,
        route,
      );
    }

    const references = [
      ...attributes(tree, "a[href]", "href"),
      ...attributes(tree, "link[href]", "href"),
      ...attributes(tree, "img[src]", "src"),
      ...attributes(tree, "script[src]", "src"),
      ...attributes(tree, 'meta[property="og:image"]', "content"),
      ...attributes(tree, "img[srcset]", "srcset").flatMap((set) =>
        set.split(",").map((candidate) => candidate.trim().split(/\s+/)[0]),
      ),
    ];
    const canonical = attributes(tree, 'link[rel="canonical"]', "href")[0];
    const pageUrl = new URL(
      route,
      canonical ?? "https://miranas.example.invalid",
    );
    for (const reference of references) {
      const url = new URL(reference, pageUrl);
      if (url.origin !== pageUrl.origin || checked.has(url.pathname)) continue;
      assert.ok(
        (await stat(new URL(pageFile(url.pathname), dist))).isFile(),
        `${route}: ${reference}`,
      );
      checked.add(url.pathname);
    }
  }
});

test("robots, canónicos e sitemap são coerentes com a origem do build", async () => {
  const robots = await readFile(new URL("robots.txt", dist), "utf8");
  const sitemap = robots.match(/^Sitemap: (\S+)$/m)?.[1];
  const home = await document("/");
  const notFound = await document("/404.html");
  assert.deepEqual(attributes(notFound, 'meta[name="robots"]', "content"), [
    "noindex,follow",
  ]);
  assert.deepEqual(attributes(notFound, 'link[rel="canonical"]', "href"), []);

  if (!sitemap) {
    assert.deepEqual(attributes(home, 'meta[name="robots"]', "content"), [
      "noindex,follow",
    ]);
    assert.deepEqual(attributes(home, 'link[rel="canonical"]', "href"), []);
    return;
  }

  const origin = new URL(sitemap).origin;
  assert.deepEqual(attributes(home, 'link[rel="canonical"]', "href"), [
    `${origin}/`,
  ]);
  const index = await readFile(
    new URL(new URL(sitemap).pathname.slice(1), dist),
    "utf8",
  );
  const parts = [...index.matchAll(/<loc>(.*?)<\/loc>/g)];
  const locations = (
    await Promise.all(
      parts.map(async ([, url]) =>
        readFile(new URL(new URL(url).pathname.slice(1), dist), "utf8"),
      ),
    )
  ).join("");
  const sitemapUrls = [...locations.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    ([, url]) => url,
  );
  const canonicals = (
    await Promise.all(
      routes.map(async (route) =>
        attributes(await document(route), 'link[rel="canonical"]', "href"),
      ),
    )
  ).flat();
  assert.deepEqual(sitemapUrls.sort(), canonicals.sort());
});

test("o preview tem um limitador próprio e o envio desligado", () => {
  const { ratelimits, previews } = unstable_readConfig({
    config: fileURLToPath(new URL("../../wrangler.jsonc", import.meta.url)),
  });
  const productionLimiter = ratelimits.find(
    ({ name }) => name === "CONTACT_RATE_LIMITER",
  );
  const previewLimiter = previews?.ratelimits?.find(
    ({ name }) => name === "CONTACT_RATE_LIMITER",
  );

  assert.ok(productionLimiter);
  assert.ok(previewLimiter, "Falta CONTACT_RATE_LIMITER em previews.");
  assert.match(previewLimiter.namespace_id, /^[1-9]\d*$/);
  assert.notEqual(previewLimiter.namespace_id, productionLimiter.namespace_id);
  assert.equal(previews.vars?.MIRANAS_CONTACT_ENABLED, "false");
});

test("o artefacto pode ser servido por Workers Static Assets", async () => {
  const headers = await readFile(new URL("_headers", dist), "utf8");
  const redirects = await readFile(new URL("_redirects", dist), "utf8");
  const home = await document("/");
  const canonical = attributes(home, 'link[rel="canonical"]', "href")[0];
  const global = headers.split(/\r?\n\r?\n/)[0];

  if (process.env.WORKERS_CI === "1") {
    assert.equal(Boolean(canonical), process.env.WORKERS_CI_BRANCH === "main");
  } else if (process.env.CF_PAGES === "1") {
    assert.equal(Boolean(canonical), process.env.CF_PAGES_BRANCH === "main");
  }

  assert.match(global, /Content-Security-Policy: .*frame-ancestors 'none'/);
  assert.doesNotMatch(global, /challenges\.cloudflare\.com/);
  const contactHeaders = headers
    .split(/\r?\n\r?\n/)
    .find((block) => block.startsWith("/contacta-nos/*"));
  assert.match(contactHeaders ?? "", /! Content-Security-Policy/);
  assert.match(
    contactHeaders ?? "",
    /script-src 'self' https:\/\/challenges.cloudflare.com; frame-src https:\/\/challenges.cloudflare.com/,
  );
  assert.match(redirects, /^\/contactos\/ \/contacta-nos\/ 301$/m);
  assert.doesNotMatch(global, /'unsafe-inline'/);
  assert.match(global, /Cache-Control: public, max-age=0, must-revalidate/);
  assert.match(
    headers,
    /\/_astro\/\*\r?\n {2}! Cache-Control\r?\n {2}Cache-Control: public, max-age=31536000, immutable/,
  );
  assert.ok(
    headers.includes(
      `${officialSiteOrigin}/*\n  Strict-Transport-Security: max-age=31536000`,
    ),
  );
  assert.ok(
    headers.includes("https://:project.pages.dev/*\n  X-Robots-Tag: noindex"),
  );
  assert.ok(
    headers.includes(
      "https://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex",
    ),
  );
  assert.equal(global.includes("X-Robots-Tag: noindex"), !canonical);
  assert.match(redirects, /^\/sitemap\.xml \/sitemap-index\.xml 301$/m);

  const files = await readdir(dist, { recursive: true });
  assert.equal(
    files.some((file) => file.startsWith("node_modules/")),
    false,
  );
  assert.equal(
    files.some((file) =>
      /(?:^|\/)(?:\.env[^/]*|_worker\.js|package(?:-lock)?\.json)(?:$|\/)/.test(
        file,
      ),
    ),
    false,
  );
  assert.equal(files.includes("sitemap-index.xml"), Boolean(canonical));
  if (canonical) assert.equal(canonical, `${officialSiteOrigin}/`);

  for (const route of routes) {
    const markup = await readFile(new URL(pageFile(route), dist), "utf8");
    assert.doesNotMatch(
      markup,
      /(?:localhost|127\.0\.0\.1|file:\/\/|\/home\/|miranas\.example\.invalid)\b/,
      route,
    );
    const tree = parse(markup);
    assert.ok(
      attributes(tree, 'link[rel="stylesheet"]', "href").length > 0,
      route,
    );
    assert.deepEqual(querySelectorAll(tree, "style"), [], route);
    assert.deepEqual(querySelectorAll(tree, "[style]"), [], route);
    const scripts = querySelectorAll(tree, "script");
    const [viewport] = attributes(tree, 'meta[name="viewport"]', "content");
    assert.equal(
      viewport,
      "width=device-width, initial-scale=1, viewport-fit=cover",
      route,
    );
    const mobileScripts = scripts.filter(
      ({ attributes }) => attributes.src === "/mobile-navigation.js",
    );
    assert.equal(mobileScripts.length, 1, route);
    assert.ok(Object.hasOwn(mobileScripts[0].attributes, "defer"), route);
    const themeScripts = scripts.filter(
      ({ attributes }) => attributes.src === "/theme.js",
    );
    assert.equal(themeScripts.length, 1, route);
    assert.deepEqual(themeScripts[0].attributes, { src: "/theme.js" }, route);
    assert.ok(
      markup.indexOf('<script src="/theme.js">') <
        markup.indexOf('rel="stylesheet"'),
      route,
    );
    assert.ok(
      scripts.every(
        ({ attributes }) =>
          attributes.src === "/theme.js" ||
          attributes.src === "/mobile-navigation.js" ||
          (route === contactPath &&
            attributes.src === "/contact-form.js" &&
            Object.hasOwn(attributes, "defer")) ||
          (attributes.type === "application/ld+json" && !attributes.src),
      ),
      route,
    );
    const [robots] = attributes(tree, 'meta[name="robots"]', "content");
    if (!canonical) assert.equal(robots, "noindex,follow", route);
    const indexes = canonical && robots === "index,follow";
    const expected = indexes ? [new URL(route, officialSiteOrigin).href] : [];
    assert.deepEqual(
      attributes(tree, 'link[rel="canonical"]', "href"),
      expected,
      route,
    );
    assert.deepEqual(
      attributes(tree, 'meta[property="og:url"]', "content"),
      expected,
      route,
    );
  }
});
