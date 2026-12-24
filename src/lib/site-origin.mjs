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
