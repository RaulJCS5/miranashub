export const officialSiteOrigin = "https://miranas.dosantos.org";

/** @param {string | undefined} raw */
export function readSiteOrigin(raw) {
  const value = raw?.trim();
  if (!value) return undefined;

  const url = URL.parse(value);
  if (!url || url.protocol !== "https:" || url.href !== url.origin + "/") {
    throw new Error("MIRANAS_SITE_URL deve conter apenas uma origem HTTPS.");
  }

  return url.origin;
}

/** @param {{ siteUrl?: string, pages?: string, branch?: string, workers?: string, workersBranch?: string }} options */
export function resolveSiteOrigin({
  siteUrl,
  pages,
  branch,
  workers,
  workersBranch,
}) {
  if (workers === "1") {
    return workersBranch === "main" ? officialSiteOrigin : undefined;
  }

  const onPages = pages === "1";
  if (onPages) {
    if (!branch?.trim()) {
      throw new Error("O build de Cloudflare Pages requer CF_PAGES_BRANCH.");
    }

    // Um preview mantém-se fora do índice mesmo com uma variável herdada.
    if (branch !== "main") return undefined;
  }

  const site = readSiteOrigin(siteUrl);
  if ((onPages || site) && site !== officialSiteOrigin) {
    throw new Error(`MIRANAS_SITE_URL deve ser ${officialSiteOrigin}.`);
  }

  return site;
}
