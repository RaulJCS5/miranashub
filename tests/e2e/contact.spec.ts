import { expect, test } from "@playwright/test";
import {
  contactEmail,
  contactEndpoint,
  contactPath,
  privacyPath,
} from "../../src/lib/contact";
import { socialLinks } from "../../src/lib/social";

test("apresenta o contacto direto e as seis ligações temporárias com o formulário indisponível", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route(contactEndpoint, (route) =>
    route.fulfill({ status: 503, json: { available: false } }),
  );
  await page.goto(contactPath);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Fala connosco",
  );
  await expect(
    page.getByRole("button", { name: "Enviar mensagem" }),
  ).toBeDisabled();
  await expect(page.getByRole("link", { name: contactEmail })).toHaveAttribute(
    "href",
    `mailto:${contactEmail}`,
  );
  const footer = page.getByRole("contentinfo");
  for (const network of socialLinks.filter(({ enabled }) => enabled)) {
    const link = footer.getByRole("link", {
      name: `${network.label} (ligação temporária), abre num novo separador`,
      exact: true,
    });
    await expect(link).toHaveAttribute("href", network.href);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
  await footer.getByRole("link", { name: "Política de privacidade" }).click();
  await expect(page).toHaveURL(privacyPath);
});

test("valida os campos e confirma o envio apenas após resposta do endpoint", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.route(/\/contacta-nos\/(\?|$)/, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /data-site-key(?:="[^"]*")?/,
      'data-site-key="sitekey-de-teste"',
    );
    await route.fulfill({ response, body });
  });
  await page.route("https://challenges.cloudflare.com/turnstile/**", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
        let verify;
        window.turnstile = {
          ready() {
            throw new Error("Turnstile.ready não suporta o script carregado em modo assíncrono.");
          },
          render(element, options) {
            verify = options.callback;
            queueMicrotask(() => verify("token-de-teste"));
            return "widget-de-teste";
          },
          reset() { queueMicrotask(() => verify("token-de-teste")); },
          remove() {},
        };
      `,
    }),
  );
  let attempts = 0;
  let requestKey: string | undefined;
  let firstSubmittedAt: string | undefined;
  let releaseFirst: () => void = () => undefined;
  const firstResponse = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });
  await page.route(contactEndpoint, async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: { available: true } });
      return;
    }
    const request = route.request().postDataJSON();
    expect(request).toMatchObject({
      creation: "natal-fitas-vermelhas",
      subject: "boneca",
      token: "token-de-teste",
    });
    attempts += 1;
    if (attempts === 1) {
      requestKey = request.idempotencyKey;
      firstSubmittedAt = request.submittedAt;
      await firstResponse;
      await route.fulfill({ status: 502, json: { error: "delivery" } });
    } else {
      expect(request.idempotencyKey).toBe(requestKey);
      expect(request.submittedAt).toBe(firstSubmittedAt);
      await route.fulfill({ json: { sent: true } });
    }
  });
  await page.goto(
    `${contactPath}?assunto=boneca&criacao=natal-fitas-vermelhas`,
  );
  const form = page.locator("form.contact-form");
  const send = form.locator('button[type="submit"]');
  await expect(send).toBeEnabled();
  await send.click();
  expect(attempts).toBe(0);
  await page.getByLabel("Nome").fill("Ana Exemplo");
  const email = page.getByLabel("Email", { exact: true });
  await email.fill("email-invalido");
  await expect(page.getByLabel("Assunto")).toHaveValue("boneca");
  await page
    .getByLabel("Mensagem", { exact: true })
    .fill("Quero saber mais sobre esta Mirana.");
  await send.click();
  expect(attempts).toBe(0);
  expect(
    await email.evaluate(
      (input: HTMLInputElement) => input.validity.typeMismatch,
    ),
  ).toBe(true);
  await email.fill("ana@example.invalid");
  await send.click();
  try {
    await expect.poll(() => attempts).toBe(1);
    await expect(send).toBeDisabled();
    await expect(send).toHaveText("A enviar…");
    await expect(form).toHaveAttribute("aria-busy", "true");
    await expect(page.getByLabel("Nome")).toBeEditable();
    await form.evaluate((element: HTMLFormElement) => element.requestSubmit());
  } finally {
    releaseFirst();
  }
  await expect(page.getByRole("alert")).toContainText(
    "Não foi possível confirmar o envio.",
  );
  await expect(page.getByLabel("Nome")).toHaveValue("Ana Exemplo");
  await send.click();
  await expect(page.getByRole("status")).toContainText(
    "Mensagem aceite para envio.",
  );
  expect(attempts).toBe(2);
  await expect(page.getByLabel("Nome")).toHaveValue("");
});

test("permite preencher e usar Tab em mobile sem chave de Turnstile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/\/contacta-nos\/$/, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /data-site-key(?:="[^"]*")?/,
      'data-site-key=""',
    );
    await route.fulfill({ response, body });
  });
  await page.goto(contactPath);
  const name = page.getByLabel("Nome");
  const email = page.getByLabel("Email", { exact: true });
  const phone = page.getByLabel("Telefone");
  const subject = page.getByLabel("Assunto");
  const message = page.getByLabel("Mensagem", { exact: true });
  await name.click();
  await page.keyboard.insertText("Ana Exemplo");
  await expect(name).toHaveValue("Ana Exemplo");
  await page.keyboard.press("Tab");
  await expect(email).toBeFocused();
  await email.fill("ana@example.invalid");
  await page.keyboard.press("Tab");
  await expect(phone).toBeFocused();
  await phone.fill("+351 912 345 678");
  await page.keyboard.press("Tab");
  await expect(subject).toBeFocused();
  await subject.selectOption("geral");
  await page.keyboard.press("Tab");
  await expect(message).toBeFocused();
  await message.fill("Primeiro texto");
  await message.fill("");
  await page.keyboard.insertText("Mensagem editada.");
  await expect(message).toHaveValue("Mensagem editada.");
  await expect(
    page.getByRole("button", { name: "Enviar mensagem" }),
  ).toBeDisabled();
});

test("mantém os campos editáveis quando o script Turnstile falha", async ({
  page,
}) => {
  await page.route(/\/contacta-nos\/$/, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /data-site-key(?:="[^"]*")?/,
      'data-site-key="sitekey-de-teste"',
    );
    await route.fulfill({ response, body });
  });
  await page.route(contactEndpoint, (route) =>
    route.fulfill({ json: { available: true } }),
  );
  await page.route("https://challenges.cloudflare.com/turnstile/**", (route) =>
    route.abort(),
  );
  await page.goto(contactPath);
  await expect(page.getByRole("status")).toContainText(
    "A verificação de segurança está indisponível.",
  );
  await page.getByLabel("Nome").fill("Ana Exemplo");
  await expect(page.getByLabel("Nome")).toHaveValue("Ana Exemplo");
  await expect(
    page.getByRole("button", { name: "Enviar mensagem" }),
  ).toBeDisabled();
});
