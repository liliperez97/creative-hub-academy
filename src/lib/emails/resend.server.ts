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

export async function sendEmail(to: string, email: RenderedEmail): Promise<string> {
  const key = process.env["RESEND_API_KEY"];
  if (!key) throw new EmailError("Falta la variable de entorno RESEND_API_KEY.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env["EMAIL_FROM"] || DEFAULT_FROM,
      to: [to],
      subject: email.subject,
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
