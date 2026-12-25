import { z } from "zod";
import { contactLimits, contactSubjects } from "../../src/lib/contact";

export const contactRequest = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1)
    .max(contactLimits.name)
    .regex(/^[^\r\n]+$/),
  email: z.string().trim().max(contactLimits.email).pipe(z.email()),
  phone: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .min(3)
        .max(contactLimits.phone)
        .regex(/^[+\d ().-]+$/)
        .regex(/\d/),
    ])
    .optional(),
  subject: z.enum(
    Object.keys(contactSubjects) as (keyof typeof contactSubjects)[],
  ),
  message: z.string().trim().min(1).max(contactLimits.message),
  creation: z
    .string()
    .max(contactLimits.creation)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  token: z.string().min(1).max(contactLimits.token),
  idempotencyKey: z.uuid(),
  submittedAt: z.iso.datetime({ precision: 3 }).optional(),
});

export async function readContactBody(request: Request) {
  if (Number(request.headers.get("content-length")) > contactLimits.body) {
    return { status: 413 } as const;
  }
  if (!request.body) return { status: 400 } as const;

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";

  try {
    let chunk = await reader.read();
    while (!chunk.done) {
      size += chunk.value.byteLength;
      if (size > contactLimits.body) {
        void reader.cancel().catch(() => undefined);
        return { status: 413 } as const;
      }
      text += decoder.decode(chunk.value, { stream: true });
      chunk = await reader.read();
    }

    const data: unknown = JSON.parse(text + decoder.decode());
    return { status: 200, data } as const;
  } catch {
    return { status: 400 } as const;
  } finally {
    reader.releaseLock();
  }
}
