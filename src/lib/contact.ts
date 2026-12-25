import { MIRANAS_CONTACT_EMAIL } from "astro:env/server";
import { z } from "zod";

export const contactEmail = MIRANAS_CONTACT_EMAIL?.trim() || undefined;

if (contactEmail && !z.email().safeParse(contactEmail).success) {
  throw new Error(
    "MIRANAS_CONTACT_EMAIL deve conter um endereço de email válido.",
  );
}

export function contactMailto(subject?: string) {
  if (!contactEmail) return undefined;

  const recipient = encodeURIComponent(contactEmail).replace("%40", "@");
  return subject
    ? `mailto:${recipient}?subject=${encodeURIComponent(subject)}`
    : `mailto:${recipient}`;
}
