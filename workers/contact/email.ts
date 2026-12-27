import { contactEmail, contactSubjects } from "../../src/lib/contact";

import type { contactRequest } from "./request";

type ContactMessage = ReturnType<typeof contactRequest.parse>;

const dateInUtc = new Intl.DateTimeFormat("pt-PT", {
  timeZone: "UTC",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function contactEmailTemplate(message: ContactMessage) {
  const subject = contactSubjects[message.subject];
  const heading = `Mensagem de ${message.name}`;
  const contactDetails = [["Email", message.email]];
  if (message.phone) contactDetails.push(["Telefone", message.phone]);
  if (message.creation) {
    contactDetails.push(["Referência da criação", message.creation]);
  }
  const metadata = [["Referência do pedido", message.idempotencyKey]];
  if (message.submittedAt) {
    metadata.push([
      "Primeira tentativa",
      `${dateInUtc.format(new Date(message.submittedAt))} UTC`,
    ]);
  }

  return {
    replyTo: message.email,
    subject: `Miranas - ${subject}`,
    text: [
      heading,
      "",
      message.message,
      "",
      ...contactDetails.map(([label, value]) => `${label}: ${value}`),
      "",
      ...metadata.map(([label, value]) => `${label}: ${value}`),
    ].join("\n"),
    html: `<html lang="pt-PT"><body>
      <main>
        <h1>${escapeHtml(heading)}</h1>
        <p>${escapeHtml(message.message).replace(/\r?\n/g, "<br>")}</p>
        <dl>${contactDetails.map(([label, value]) => `<dt><strong>${label}</strong></dt><dd>${escapeHtml(value)}</dd>`).join("")}</dl>
      </main>
      <footer>
        <p><small>${metadata.map(([label, value]) => `${label}: ${escapeHtml(value)}`).join("<br>")}</small></p>
      </footer>
    </body></html>`,
  };
}

export async function sendWithResend(
  email: ReturnType<typeof contactEmailTemplate>,
  { apiKey, idempotencyKey }: { apiKey: string; idempotencyKey: string },
  fetcher: typeof fetch,
) {
  const response = await fetcher("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `miranas-contact/${idempotencyKey}`,
    },
    body: JSON.stringify({
      from: `Miranas <${contactEmail}>`,
      to: [contactEmail],
      reply_to: email.replyTo,
      subject: email.subject,
      text: email.text,
      html: email.html,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 429) return "busy";
  if (!response.ok) return "failed";

  const result: unknown = await response.json();
  if (
    typeof result === "object" &&
    result !== null &&
    "id" in result &&
    typeof result.id === "string" &&
    result.id.trim().length > 0
  ) {
    return "accepted";
  }
  return "failed";
}
