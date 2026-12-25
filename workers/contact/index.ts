import { contactEndpoint, turnstileAction } from "../../src/lib/contact";
import {
  officialSiteOrigin,
  readSiteOrigin,
} from "../../src/lib/site-origin.mjs";
import { contactEmailTemplate, resendProvider } from "./email";
import { contactRequest, readContactBody } from "./request";

export interface ContactEnv {
  MIRANAS_CONTACT_ENABLED?: string;
  MIRANAS_CONTACT_ORIGIN?: string;
  MIRANAS_EMAIL_PROVIDER?: string;
  RESEND_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  CONTACT_RATE_LIMITER?: {
    limit(options: { key: string }): Promise<{ success: boolean }>;
  };
}

interface WorkerEnv extends ContactEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

function reply(status: number, body: object, headers?: Record<string, string>) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}

export async function handleContact(
  request: Request,
  env: ContactEnv,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  const url = new URL(request.url);
  let origin: string;
  try {
    origin = readSiteOrigin(env.MIRANAS_CONTACT_ORIGIN) ?? officialSiteOrigin;
  } catch {
    return reply(503, { error: "unavailable" });
  }
  if (url.origin !== origin || url.pathname !== contactEndpoint)
    return reply(404, { error: "not_found" });

  const {
    RESEND_API_KEY: apiKey,
    TURNSTILE_SECRET_KEY: secret,
    CONTACT_RATE_LIMITER: limiter,
  } = env;
  const enabled =
    env.MIRANAS_CONTACT_ENABLED === "true" &&
    env.MIRANAS_EMAIL_PROVIDER === "resend" &&
    Boolean(apiKey && secret && limiter);

  if (request.method === "GET")
    return reply(enabled ? 200 : 503, { available: enabled });
  if (request.method !== "POST")
    return reply(405, { error: "method" }, { Allow: "GET, POST" });
  if (request.headers.get("Origin") !== origin)
    return reply(403, { error: "origin" });
  if (!enabled || !apiKey || !secret || !limiter)
    return reply(503, { error: "unavailable" });
  if (
    request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return reply(415, { error: "type" });

  try {
    const ip = request.headers.get("CF-Connecting-IP");
    if (!ip) return reply(503, { error: "unavailable" });
    if (!(await limiter.limit({ key: ip })).success)
      return reply(429, { error: "rate_limit" }, { "Retry-After": "60" });

    const body = await readContactBody(request);
    if (body.status !== 200) return reply(body.status, { error: "invalid" });
    const data = contactRequest.safeParse(body.data);
    if (!data.success) {
      const fields = [
        ...new Set(
          data.error.issues
            .map(({ path }) => path[0])
            .filter((field) => typeof field === "string"),
        ),
      ];
      return reply(400, { error: "invalid", fields });
    }

    const result = await fetcher(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({ secret, response: data.data.token }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!result.ok) return reply(503, { error: "unavailable" });
    const verification = (await result.json()) as {
      success?: boolean;
      hostname?: string;
      action?: string;
    };
    if (
      verification?.success !== true ||
      verification.hostname !== url.hostname ||
      verification.action !== turnstileAction
    )
      return reply(422, { error: "challenge" });

    const sent = await resendProvider(apiKey, fetcher).send(
      contactEmailTemplate(data.data),
      data.data.idempotencyKey,
    );
    return sent
      ? reply(200, { sent: true })
      : reply(502, { error: "delivery" });
  } catch {
    return reply(503, { error: "unavailable" });
  }
}

export default {
  fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      return handleContact(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
