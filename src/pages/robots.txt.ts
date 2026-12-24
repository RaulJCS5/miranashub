import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) => {
  const rules = site
    ? `User-agent: *\nAllow: /\nSitemap: ${new URL(
        "/sitemap-index.xml",
        site,
      )}\n`
    : "User-agent: *\nAllow: /\n";
  return new Response(rules, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
