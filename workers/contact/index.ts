import { contactEndpoint, turnstileAction } from "../../src/lib/contact";
import {
  officialSiteOrigin,
  readSiteOrigin,
} from "../../src/lib/site-origin.mjs";
import { contactEmailTemplate, sendWithResend } from "./email";
import { contactRequest, readContactBody } from "./request";

export interface ContactEnv {
  MIRANAS_CONTACT_ENABLED?: string;
  MIRANAS_CONTACT_ORIGIN?: string;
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

function serviceFailure(
  stage: "configuration" | "rate_limit" | "turnstile" | "resend",
  status: 502 | 503 | 504,
  error = "unavailable",
) {
  console.warn("miranas.contact.service_failure", { stage, status });
  return reply(status, { error });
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
    Boolean(apiKey?.trim() && secret?.trim() && limiter);

  if (request.method === "GET") {
    if (env.MIRANAS_CONTACT_ENABLED === "true" && !enabled) {
      console.warn("miranas.contact.service_failure", {
        stage: "configuration",
        status: 503,
      });
    }
    return reply(enabled ? 200 : 503, { available: enabled });
  }
  if (request.method !== "POST")
    return reply(405, { error: "method" }, { Allow: "GET, POST" });
  if (request.headers.get("Origin") !== origin)
    return reply(403, { error: "origin" });
  if (!enabled || !apiKey || !secret || !limiter)
    return serviceFailure("configuration", 503);
  if (
    request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return reply(415, { error: "type" });

  let stage: "rate_limit" | "turnstile" | "resend" = "rate_limit";
  try {
    const ip = request.headers.get("CF-Connecting-IP");
    if (!ip) return serviceFailure(stage, 503);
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

    stage = "turnstile";
    const result = await fetcher(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({ secret, response: data.data.token }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!result.ok) return serviceFailure(stage, 503);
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

    stage = "resend";
    const outcome = await sendWithResend(
      contactEmailTemplate(data.data),
      { apiKey, idempotencyKey: data.data.idempotencyKey },
      fetcher,
    );
    if (outcome === "accepted") return reply(200, { sent: true });
    if (outcome === "busy") return serviceFailure(stage, 503, "provider_busy");
    return serviceFailure(stage, 502, "delivery");
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return serviceFailure(stage, 504);
    }
    return serviceFailure(stage, 503);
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
