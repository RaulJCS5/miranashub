import { devices, expect, test } from "@playwright/test";

import { contentFixture, editorialRoutes } from "../content-fixtures.mjs";
import { collectionPath, dollPath } from "../../src/features/catalog/paths";
import { contactEndpoint } from "../../src/lib/contact";

const { publicDolls, publicCollections } = await contentFixture();
const routes = [
  ...editorialRoutes,
  ...publicDolls.map(({ slug }) => dollPath(slug)),
  ...publicCollections.map(({ slug }) => collectionPath(slug)),
];

test("navega da montra para a Bailarina e confirma os pormenores publicados", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-PT");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Não têm boca, porque falam com o coração.",
  );
  await expect(page.locator(".site-header .wordmark img")).toHaveAttribute(
    "src",
    "/brand/logo-pink.svg",
  );
  const iconLinks = page.locator(
    'head link[rel="icon"], head link[rel="apple-touch-icon"]',
  );
  await expect(iconLinks).toHaveCount(4);
  const icons = await iconLinks.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("href") ?? ""),
  );
  expect(icons).toEqual([
    "/favicon.ico",
    "/brand/tab-icon-light.svg",
    "/brand/tab-icon.svg",
    "/brand/apple-touch-icon.png",
  ]);
  for (const icon of icons)
    expect((await page.request.get(icon)).ok(), icon).toBe(true);
  await page.getByRole("link", { name: "Descobrir as Miranas" }).click();
  await expect(page).toHaveURL("/bonecas/");
  await page.getByRole("link", { name: "Bailarina", exact: true }).click();
  await expect(page).toHaveURL("/bonecas/bailarina/");
  await expect(page.getByRole("heading", { name: "Bailarina" })).toBeVisible();
  await expect(
    page.getByText("Os anjos ao fundo", { exact: false }),
  ).toBeVisible();
  await expect(page.getByText("Tecido, Tule")).toBeVisible();
  await expect(page.getByText("Dimensões", { exact: true })).toHaveCount(0);
});

test("dá acesso às duas bonecas de Natal a partir de Épocas especiais", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Navegação principal" })
    .getByRole("link", { name: "Épocas especiais" })
    .click();
  await page.getByRole("link", { name: "Natal", exact: true }).click();
  await expect(page).toHaveURL("/colecoes/natal/");
  const dolls = page
    .getByRole("region", { name: "Bonecas da coleção" })
    .getByRole("listitem");
  await expect(dolls).toHaveCount(2);
  await expect(dolls.first()).toBeInViewport({ ratio: 0.25 });
  await expect(
    page.getByRole("region", { name: "Fotografias da coleção" }),
  ).toHaveCount(0);

  for (const doll of publicDolls.filter(
    ({ collectionId }) => collectionId === "miranas-natal",
  )) {
    const path = dollPath(doll.slug);
    expect((await page.request.get(path)).status(), path).toBe(200);
    await dolls.getByRole("link", { name: doll.title }).click();
    await expect(page).toHaveURL(path);
    expect([200, 304], `Estado após recarregar ${path}`).toContain(
      (await page.reload())?.status(),
    );
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { name: doll.title })).toBeVisible();
    await page.getByRole("link", { name: "Natal", exact: true }).click();
    await expect(page).toHaveURL("/colecoes/natal/");
  }
});

test("abre fotografias e encontra contactos a partir de uma ficha", async ({
  page,
}) => {
  await page.goto("/");
  const season = page.getByRole("region", { name: "Natal" });
  await expect(season.locator(".card-link")).toHaveCount(2);
  await season.getByRole("link", { name: "Natal com fitas vermelhas" }).click();
  await expect(page).toHaveURL("/bonecas/natal-fitas-vermelhas/");
  const photoLink = page.getByRole("link", {
    name: "Ver fotografia em tamanho maior",
  });
  const image = await photoLink.getAttribute("href");
  expect(image).toMatch(/^\/_astro\/.+\.webp$/);
  const response = await page.request.get(image ?? "");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("image/webp");
  await page.getByRole("link", { name: "Pedir informações" }).click();
  await expect(page).toHaveURL(
    /\/contacta-nos\/\?assunto=boneca&criacao=natal-fitas-vermelhas$/,
  );
  await expect(
    page.getByRole("heading", { name: "Fala connosco" }),
  ).toBeVisible();
});

test("o menu móvel e o atalho para o conteúdo funcionam por teclado, sem JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    javaScriptEnabled: false,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Saltar para o conteúdo" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  const menu = page.locator("summary").filter({ hasText: "Menu" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  const dollsLink = page
    .getByRole("navigation", { name: "Navegação principal" })
    .getByRole("link", { name: "As bonecas" });
  await expect(dollsLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/bonecas/");
  await context.close();
});

test("respeita o movimento reduzido e apresenta uma página de erro utilizável", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("[data-scroll]").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  const response = await page.goto("/pagina-inexistente/");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Página não encontrada" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Voltar ao início" }).click();
  await expect(page).toHaveURL("/");
});

for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
  test(
    `rotas, imagens, links e dimensões a ${width}px`,
    {
      tag:
        width === 320 || width === 1440
          ? "@auditoria-rotas"
          : "@auditoria-completa",
    },
    async ({ page }) => {
      test.setTimeout(75_000);
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({
        colorScheme: [320, 390, 768, 1440].includes(width) ? "dark" : "light",
      });
      // O servidor de preview Astro só serve o HTML estático. A API tem testes próprios.
      await page.route(contactEndpoint, (route) =>
        route.fulfill({ json: { available: false } }),
      );
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("response", (response) => {
        if (response.status() >= 400)
          errors.push(`${response.status()} ${response.url()}`);
      });
      const links = new Set<string>();

      for (const route of routes) {
        expect((await page.goto(route))?.status(), route).toBe(200);
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
          route,
        ).toBe(true);
        for (const image of await page.locator("img").all()) {
          await image.scrollIntoViewIfNeeded();
          await expect
            .poll(() =>
              image.evaluate(
                (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
              ),
            )
            .toBe(true);
        }

        const paths = await page
          .locator("a[href^='/']")
          .evaluateAll((anchors) =>
            anchors.map((anchor) => anchor.getAttribute("href") ?? ""),
          );
        paths.forEach((path) => links.add(path));
      }

      for (const path of links)
        expect((await page.request.get(path)).status(), path).toBe(200);
      expect(errors).toEqual([]);
    },
  );
}

test("o menu por toque abre a coleção de Natal no perfil de iPhone", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "webkit", "Perfil iPhone em WebKit");
  const context = await browser.newContext({
    ...devices["iPhone 13"],
    javaScriptEnabled: false,
  });
  const page = await context.newPage();
  await page.goto("/");
  await page.locator("summary").filter({ hasText: "Menu" }).tap();
  await page
    .getByRole("navigation", { name: "Navegação principal" })
    .getByRole("link", { name: "Épocas especiais" })
    .tap();
  await page.getByRole("link", { name: "Natal", exact: true }).tap();
  await expect(page).toHaveURL("/colecoes/natal/");
  await expect(page.locator(".catalog-card")).toHaveCount(2);

  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/");
  await page.locator("summary").filter({ hasText: "Menu" }).tap();
  await expect(
    page
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Contacta-nos" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await context.close();
});

test("contactos e montra mantêm o âmbito editorial", async ({ page }) => {
  await page.goto("/contacta-nos/");
  await expect(page.locator("a[href^='tel:']")).toHaveCount(0);
  await page.goto("/bonecas/");
  await expect(
    page.getByText(/checkout|carrinho|iniciar sessão|\d+[,.]\d{2}\s?€/i),
  ).toHaveCount(0);
});
