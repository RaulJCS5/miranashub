import { contactEmail, contactSubjects } from "../../src/lib/contact";

type ContactMessage = {
  name: string;
  email: string;
  phone?: string;
  subject: keyof typeof contactSubjects;
  message: string;
  creation?: string;
};

type OutgoingEmail = {
  replyTo: string;
  subject: string;
  text: string;
};

export function contactEmailTemplate(message: ContactMessage): OutgoingEmail {
  const subject = contactSubjects[message.subject];
  return {
    replyTo: message.email,
    subject: `Contacto Miranas: ${subject}`,
    text: [
      "Nova mensagem do formulário Miranas",
      "",
      `Nome: ${message.name}`,
      `Email: ${message.email}`,
      ...(message.phone ? [`Telefone: ${message.phone}`] : []),
      `Assunto: ${subject}`,
      ...(message.creation
        ? [`Referência da criação: ${message.creation}`]
        : []),
      "",
      "Mensagem",
      message.message,
    ].join("\n"),
  };
}

export function resendProvider(apiKey: string, fetcher: typeof fetch = fetch) {
  return {
    async send(email: OutgoingEmail, idempotencyKey: string) {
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
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return false;
      const result: unknown = await response.json();
      return (
        typeof result === "object" &&
        result !== null &&
        "id" in result &&
        typeof result.id === "string" &&
        result.id.length > 0
      );
    },
  };
}
