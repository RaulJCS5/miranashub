import { describe, expect, it, vi } from "vitest";
import { officialSiteOrigin } from "../../src/lib/site-origin.mjs";
import worker from "../../workers/contact/index";

describe("encaminhamento do Worker", () => {
  it.each([
    ["/colecoes/natal/", 200],
    ["/em-falta/", 404],
  ] as const)(
    "delega %s ao serviço de ficheiros estáticos",
    async (path, status) => {
      const request = new Request(new URL(path, officialSiteOrigin));
      const response = new Response("HTML", { status });
      const fetch = vi.fn().mockResolvedValue(response);

      expect(await worker.fetch(request, { ASSETS: { fetch } })).toBe(response);
      expect(fetch).toHaveBeenCalledExactlyOnceWith(request);
    },
  );

  it.each(["/api", "/api/indisponivel"])(
    "devolve 404 em JSON para %s",
    async (path) => {
      const fetch = vi.fn();
      const request = new Request(new URL(path, officialSiteOrigin));
      const response = await worker.fetch(request, { ASSETS: { fetch } });

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: "not_found" });
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it("mantém o formulário indisponível sem secrets", async () => {
    const fetch = vi.fn();
    const request = new Request(new URL("/api/contact", officialSiteOrigin));
    const response = await worker.fetch(request, {
      ASSETS: { fetch },
      MIRANAS_CONTACT_ENABLED: "true",
      MIRANAS_EMAIL_PROVIDER: "resend",
    });

    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ available: false });
    expect(fetch).not.toHaveBeenCalled();
  });
});
