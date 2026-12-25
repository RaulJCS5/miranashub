import { describe, expect, it, vi } from "vitest";
import {
  contactEmail,
  contactEndpoint,
  contactLimits,
  turnstileAction,
} from "../../src/lib/contact";
import { officialSiteOrigin } from "../../src/lib/site-origin.mjs";
import { handleContact, type ContactEnv } from "../../workers/contact/index";

const url = officialSiteOrigin + contactEndpoint;
const message = {
  name: "Ana Exemplo",
  email: "ana@example.invalid",
  phone: "+351 912 345 678",
  subject: "boneca",
  message: "Gostaria de saber mais sobre esta criação.",
  creation: "natal-fitas-vermelhas",
  token: "token-de-teste",
  idempotencyKey: "42281e2d-2ac0-46e7-9e45-fff54ad1a096",
};

function submit(data: unknown = message, origin = officialSiteOrigin) {
  return new Request(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      "CF-Connecting-IP": "192.0.2.10",
    },
    body: JSON.stringify(data),
  });
}

function setup() {
  const limit = vi.fn(async () => ({ success: true }));
  const env = {
    MIRANAS_CONTACT_ENABLED: "true",
    MIRANAS_EMAIL_PROVIDER: "resend",
    RESEND_API_KEY: "resend-test",
    TURNSTILE_SECRET_KEY: "turnstile-test",
    CONTACT_RATE_LIMITER: { limit },
  } satisfies ContactEnv;
  const verification = {
    success: true,
    hostname: new URL(officialSiteOrigin).hostname,
    action: turnstileAction,
  };
  const fetcher = vi.fn<typeof fetch>();
  fetcher.mockResolvedValueOnce(Response.json(verification));
  fetcher.mockResolvedValueOnce(Response.json({ id: "email-de-teste" }));
  return { env, fetcher, limit, verification };
}

describe("Worker de contacto", () => {
  it("fica indisponível sem ativação ou sem uma credencial", async () => {
    const { env, fetcher } = setup();
    expect((await handleContact(new Request(url), {}, fetcher)).status).toBe(
      503,
    );
    expect(
      (
        await handleContact(
          submit(),
          { ...env, RESEND_API_KEY: undefined },
          fetcher,
        )
      ).status,
    ).toBe(503);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("verifica a origem, o método e o limite antes de chamar serviços externos", async () => {
    const { env, fetcher, limit } = setup();
    expect(
      (
        await handleContact(
          submit(message, "https://exemplo.invalid"),
          env,
          fetcher,
        )
      ).status,
    ).toBe(403);
    expect(
      (await handleContact(new Request(url, { method: "PUT" }), env, fetcher))
        .status,
    ).toBe(405);
    limit.mockResolvedValueOnce({ success: false });
    const blocked = await handleContact(submit(), env, fetcher);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBe("60");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("mantém o limite de bytes também quando o pedido não declara o tamanho", async () => {
    const { env, fetcher } = setup();
    const response = await handleContact(
      submit({ ...message, message: "a".repeat(contactLimits.body) }),
      env,
      fetcher,
    );
    expect(response.status).toBe(413);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([
    { email: "endereço inválido" },
    { subject: "reserva" },
    { message: " " },
    { message: "x".repeat(contactLimits.message + 1) },
    { creation: "referência com espaços" },
  ])(
    "rejeita campos inválidos antes da verificação externa (%j)",
    async (change) => {
      const { env, fetcher } = setup();
      const response = await handleContact(
        submit({ ...message, ...change }),
        env,
        fetcher,
      );
      expect(response.status).toBe(400);
      expect(fetcher).not.toHaveBeenCalled();
    },
  );

  it.each([
    { success: false },
    { hostname: "outro.example.invalid" },
    { action: "outra" },
  ])(
    "exige confirmação Turnstile para o hostname e a ação corretos",
    async (change) => {
      const { env, fetcher, verification } = setup();
      fetcher
        .mockReset()
        .mockResolvedValueOnce(Response.json({ ...verification, ...change }));
      expect((await handleContact(submit(), env, fetcher)).status).toBe(422);
      expect(fetcher).toHaveBeenCalledTimes(1);
    },
  );

  it("envia para a caixa oficial com Reply-To e confirma apenas após aceitação", async () => {
    const { env, fetcher, limit } = setup();
    const response = await handleContact(submit(), env, fetcher);

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({ sent: true });
    expect(limit).toHaveBeenCalledWith({ key: "192.0.2.10" });
    expect(fetcher.mock.calls[0][0]).toBe(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    );
    expect(
      (fetcher.mock.calls[0][1]?.body as URLSearchParams).has("remoteip"),
    ).toBe(false);
    const [provider, init] = fetcher.mock.calls[1];
    expect(provider).toBe("https://api.resend.com/emails");
    expect(new Headers(init?.headers).get("Idempotency-Key")).toContain(
      message.idempotencyKey,
    );
    const payload = JSON.parse(String(init?.body));
    expect(payload).toMatchObject({
      from: `Miranas <${contactEmail}>`,
      to: [contactEmail],
      reply_to: message.email,
    });
    expect(payload.text).toContain(message.message);
    expect(payload.text).toContain(message.creation);
    expect(payload.html).toBeUndefined();
  });

  it.each([502, 200])(
    "não confirma quando o fornecedor falha ou não devolve um ID (%s)",
    async (status) => {
      const { env, fetcher, verification } = setup();
      fetcher
        .mockReset()
        .mockResolvedValueOnce(Response.json(verification))
        .mockResolvedValueOnce(
          Response.json({ error: "provider-test" }, { status }),
        );
      const response = await handleContact(submit(), env, fetcher);
      expect(response.status).toBe(502);
      await expect(response.json()).resolves.toEqual({ error: "delivery" });
    },
  );
});
