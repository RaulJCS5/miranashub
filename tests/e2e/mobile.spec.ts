import { devices, expect, test, type Page } from "@playwright/test";

const themes = [
  ["light", "rgb(250, 247, 242)"],
  ["dark", "rgb(25, 22, 25)"],
] as const;

async function expectNoOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
}

for (const [colorScheme, background] of themes) {
  test(`navegação e galeria no telemóvel em modo ${colorScheme}`, async ({
    browser,
    browserName,
  }, testInfo) => {
    test.skip(
      browserName === "firefox",
      "Perfis de toque em Chromium e WebKit",
    );
    test.setTimeout(60_000);

    const portrait =
      devices[browserName === "webkit" ? "iPhone 17" : "Pixel 10"];
    const landscape =
      devices[
        browserName === "webkit" ? "iPhone 17 landscape" : "Pixel 10 landscape"
      ];
    const context = await browser.newContext({
      ...portrait,
      colorScheme,
      reducedMotion: "reduce",
    });
    try {
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("/");
      const menu = page.locator(".mobile-menu");
      const summary = menu.locator("summary");
      const theme = page.getByRole("combobox", { name: "Tema do site" });
      const mobileNav = menu.getByRole("navigation", {
        name: "Navegação principal",
      });

      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        background,
      );
      await expect(theme).toHaveValue("system");
      await expect(page.locator(".desktop-nav")).toBeHidden();
      await expectNoOverflow(page);
      for (const control of [
        summary,
        theme,
        page.locator(".site-header .wordmark"),
      ]) {
        const bounds = await control.boundingBox();
        expect(bounds?.width).toBeGreaterThanOrEqual(44);
        expect(bounds?.height).toBeGreaterThanOrEqual(44);
      }
      const header = page.locator(".site-header");
      await expect(header).toHaveCSS("position", "sticky");
      await page.evaluate(() => window.scrollTo(0, 340));
      await expect(summary).toBeInViewport();
      await page.evaluate(() => window.scrollTo(0, 0));
      await testInfo.attach("abertura", {
        body: await page.screenshot({ animations: "disabled" }),
        contentType: "image/png",
      });

      await summary.tap();
      await expect(mobileNav).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(mobileNav).toBeHidden();
      await expect(summary).toBeFocused();
      await summary.tap();
      await page.touchscreen.tap(1, portrait.viewport.height - 4);
      await expect(mobileNav).toBeHidden();
      await summary.tap();
      await mobileNav.getByRole("link", { name: "Épocas especiais" }).tap();
      await expect(page).toHaveURL("/epocas-especiais/");
      await page.getByRole("link", { name: "Natal", exact: true }).tap();
      await expect(page.locator(".catalog-card")).toHaveCount(2);
      await expectNoOverflow(page);
      await page.getByRole("link", { name: "Natal com fitas vermelhas" }).tap();

      const firstPhoto = page.locator(".doll-gallery img").first();
      await firstPhoto.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          firstPhoto.evaluate((image: HTMLImageElement) => image.naturalWidth),
        )
        .toBeGreaterThan(0);
      await expect(firstPhoto).toHaveCSS("filter", "none");
      const photoLink = page
        .getByRole("link", { name: "Ver fotografia em tamanho maior" })
        .first();
      const photoBounds = await photoLink.boundingBox();
      expect(photoBounds?.height).toBeGreaterThanOrEqual(44);
      const photo = await photoLink.getAttribute("href");
      expect(
        (await page.request.get(photo ?? "")).headers()["content-type"],
      ).toContain("image/webp");
      await expectNoOverflow(page);
      await testInfo.attach("ficha-natal", {
        body: await page.screenshot({ animations: "disabled" }),
        contentType: "image/png",
      });

      await page.setViewportSize(landscape.viewport);
      await page.goto("/");
      await page.addStyleTag({
        content:
          ":root { --edge-gutter: 48px; --safe-top: 20px; --safe-bottom: 24px; }",
      });
      await expect(header).toHaveCSS("padding-top", "20px");
      await summary.tap();
      const bounds = await mobileNav.boundingBox();
      expect(bounds?.x).toBeGreaterThanOrEqual(48);
      expect((bounds?.y ?? 0) + (bounds?.height ?? 0)).toBeLessThanOrEqual(
        landscape.viewport.height - 24,
      );
      await mobileNav
        .getByRole("link", { name: "Contacta-nos" })
        .scrollIntoViewIfNeeded();
      await expect(
        mobileNav.getByRole("link", { name: "Contacta-nos" }),
      ).toBeInViewport();
      await expectNoOverflow(page);
      await testInfo.attach("menu-em-paisagem", {
        body: await page.screenshot({ animations: "disabled" }),
        contentType: "image/png",
      });
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  });
}
