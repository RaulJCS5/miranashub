import { contactEmail, contactSubjects } from "../../src/lib/contact";

import type { contactRequest } from "./request";

type ContactMessage = ReturnType<typeof contactRequest.parse>;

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
  const rows = [
    ["Nome", message.name],
    ["Email", message.email],
    ["Assunto", subject],
    ["Referência do pedido", message.idempotencyKey],
  ];
  if (message.phone) rows.push(["Telefone", message.phone]);
  if (message.creation) rows.push(["Referência da criação", message.creation]);
  if (message.submittedAt) {
    rows.push([
      "Primeira tentativa (UTC)",
      message.submittedAt.replace("T", " ").replace("Z", ""),
    ]);
  }
  const heading = "Nova mensagem do formulário Miranas";
  return {
    replyTo: message.email,
    subject: `Contacto Miranas: ${subject}`,
    text: [
      heading,
      "",
      ...rows.map(([label, value]) => `${label}: ${value}`),
      "",
      "Mensagem",
      message.message,
    ].join("\n"),
    html: `<html lang="pt-PT"><body>
      <main>
        <h1>${heading}</h1>
        <dl>${rows.map(([label, value]) => `<dt><strong>${label}</strong></dt><dd>${escapeHtml(value)}</dd>`).join("")}</dl>
        <h2>Mensagem</h2>
        <p>${escapeHtml(message.message).replace(/\r?\n/g, "<br>")}</p>
      </main>
    </body></html>`,
  };
}

export function resendProvider(apiKey: string, fetcher: typeof fetch = fetch) {
  return {
    async send(
      email: ReturnType<typeof contactEmailTemplate>,
      idempotencyKey: string,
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
      return typeof result === "object" &&
        result !== null &&
        "id" in result &&
        typeof result.id === "string" &&
        result.id.trim().length > 0
        ? "accepted"
        : "failed";
    },
  };
}
