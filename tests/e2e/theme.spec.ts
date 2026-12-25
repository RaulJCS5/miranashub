import { expect, test } from "@playwright/test";

const storageKey = "miranas.appearance";
const pageColors = { light: "rgb(250, 247, 242)", dark: "rgb(25, 22, 25)" };
const natal = "/colecoes/natal/";

test("segue o sistema, guarda a escolha e mantém o tema durante a navegação", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  const theme = page.getByRole("combobox", { name: "Tema do site" });
  await expect(theme).toHaveValue("system");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    pageColors.dark,
  );

  await theme.selectOption("light");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    pageColors.light,
  );
  await page.reload();
  await expect(theme).toHaveValue("light");
  await page.goto(natal, { waitUntil: "commit" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator(".catalog-card")).toHaveCount(2);
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    pageColors.light,
  );

  await theme.selectOption("system");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    pageColors.dark,
  );
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    pageColors.light,
  );
  await theme.selectOption("dark");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    pageColors.dark,
  );
  await expect(page.locator('meta[data-theme-color="dark"]')).toHaveAttribute(
    "media",
    "all",
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe("dark");
});

test("aplica a escolha antes de apresentar o corpo da página", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    localStorage.setItem(key, "dark");
    const observer = new MutationObserver(() => {
      if (!document.body) return;
      Object.assign(window, {
        firstTheme: document.documentElement.dataset.theme,
      });
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  }, storageKey);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  expect(
    await page.evaluate(
      () => (window as Window & { firstTheme?: string }).firstTheme,
    ),
  ).toBe("dark");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    pageColors.dark,
  );
});

test("permite mudar o tema nesta página quando o armazenamento está bloqueado", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Armazenamento indisponível", "SecurityError");
      },
    });
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  const theme = page.getByRole("combobox", { name: "Tema do site" });
  await expect(theme).toHaveValue("system");
  await theme.focus();
  await expect(theme).toBeFocused();
  await theme.selectOption("dark");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    pageColors.dark,
  );
  expect(errors).toEqual([]);
});

test("herda a preferência do dispositivo sem JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    colorScheme: "dark",
    viewport: { width: 320, height: 820 },
  });
  try {
    const page = await context.newPage();
    await page.goto(natal);
    await expect(
      page.getByRole("combobox", { name: "Tema do site" }),
    ).toHaveCount(0);
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      pageColors.dark,
    );
    await expect(page.locator(".catalog-card")).toHaveCount(2);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  } finally {
    await context.close();
  }
});

test(
  "regista a abertura e a coleção de Natal nos dois temas",
  { tag: "@auditoria-completa" },
  async ({ page }, testInfo) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const colorScheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        for (const [label, route] of [
          ["início", "/"],
          ["natal", natal],
        ]) {
          await page.goto(route);
          await expect(page.locator("body")).toHaveCSS(
            "background-color",
            pageColors[colorScheme],
          );
          await testInfo.attach(`${label}-${colorScheme}-${width}`, {
            body: await page.screenshot({ animations: "disabled" }),
            contentType: "image/png",
          });
        }
      }
    }
  },
);
