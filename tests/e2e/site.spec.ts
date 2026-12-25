import { expect, test } from "@playwright/test";

const routes = [
  "/",
  "/bonecas/",
  "/bonecas/bailarina/",
  "/bonecas/natal-meias-riscadas/",
  "/colecoes/",
  "/colecoes/natal/",
  "/epocas-especiais/",
  "/a-nossa-historia/",
  "/processo/",
  "/contactos/",
];

test("navega da montra para a Bailarina e confirma os pormenores publicados", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-PT");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Só têm olhos, porque falam com o coração.",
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
    "/brand/logo-pink.svg?v=heart",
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
  await dolls.getByRole("link", { name: "Natal com meias riscadas" }).click();
  await expect(page).toHaveURL("/bonecas/natal-meias-riscadas/");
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
  const menu = page.getByText("Menu", { exact: true });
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

for (const width of [390, 820, 1440]) {
  test(`rotas, imagens, links e dimensões a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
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
  });
}

test("contactos e montra mantêm o âmbito editorial", async ({ page }) => {
  await page.goto("/contactos/");
  await expect(
    page.locator("form, a[href^='mailto:'], a[href^='tel:']"),
  ).toHaveCount(0);
  await page.goto("/bonecas/");
  await expect(
    page.getByText(/checkout|carrinho|iniciar sessão|\d+[,.]\d{2}\s?€/i),
  ).toHaveCount(0);
});
