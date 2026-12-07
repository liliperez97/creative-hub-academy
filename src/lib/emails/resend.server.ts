// Envío de emails con la API de Resend. Solo en el servidor: usa RESEND_API_KEY.
import type { RenderedEmail } from "./templates";

// Sin dominio propio se envía desde la dirección de pruebas de Resend, que solo puede
// escribir al email de la cuenta de Resend. Con dominio verificado, se cambia EMAIL_FROM.
const DEFAULT_FROM = "Academia Creativa <onboarding@resend.dev>";

export class EmailError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

/**
 * Modo pruebas: si EMAIL_TEST_TO tiene valor, todos los emails van a esa dirección en vez de
 * al destinatario real, y el asunto dice a quién iban. Sirve para recibirlo todo mientras no
 * haya dominio verificado. Con dominio propio, se deja vacía.
 */
export function resolveRecipient(
  to: string,
  subject: string,
  testTo = process.env["EMAIL_TEST_TO"]?.trim(),
): { to: string; subject: string } {
  if (!testTo || testTo.toLowerCase() === to.toLowerCase()) return { to, subject };
  return { to: testTo, subject: `[Prueba · para ${to}] ${subject}` };
}

export async function sendEmail(to: string, email: RenderedEmail): Promise<string> {
  const key = process.env["RESEND_API_KEY"];
  if (!key) throw new EmailError("Falta la variable de entorno RESEND_API_KEY.");
  const recipient = resolveRecipient(to, email.subject);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env["EMAIL_FROM"] || DEFAULT_FROM,
      to: [recipient.to],
      subject: recipient.subject,
      html: email.html,
      text: email.text,
    }),
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error(`[email] Resend respondió ${response.status}: ${detail}`);
    throw new EmailError(
      response.status === 403
        ? "Resend no permite este destinatario: sin dominio verificado, solo envía al email de la cuenta de Resend."
        : "No se pudo enviar el email.",
      response.status,
    );
  }
  const { id } = (await response.json()) as { id: string };
  return id;
}
