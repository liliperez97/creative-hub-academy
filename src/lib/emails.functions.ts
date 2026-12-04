import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isAdmin } from "./roles";
import { siteOrigin } from "./emails/site-url";

// Los módulos de servidor (Resend y la clave secreta de Supabase) se cargan dentro de cada
// handler: este archivo también se incluye en el código del navegador.
const serverModules = () =>
  Promise.all([
    import("./emails/flows.server"),
    import("@/integrations/supabase/client.server"),
    import("./emails/resend.server"),
    import("./emails/templates"),
  ]);

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "No se pudo enviar el email.";

/**
 * Bienvenida al alumno. La app la pide al entrar con la cuenta ya confirmada; si ya se
 * envió, no hace nada. Un fallo de envío no bloquea al alumno: se reintenta en su siguiente visita.
 */
export const sendWelcomeEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (await isAdmin(context.supabase, context.userId)) return { status: "skipped" as const };
    const [{ sendWelcome }, { supabaseAdmin }] = await serverModules();
    try {
      return { status: await sendWelcome(supabaseAdmin, context.userId, siteOrigin(getRequest())) };
    } catch (error) {
      console.error("[email] No se pudo enviar la bienvenida", error);
      return { status: "failed" as const };
    }
  });

async function requireAdmin(context: { supabase: Parameters<typeof isAdmin>[0]; userId: string }) {
  if (!(await isAdmin(context.supabase, context.userId)))
    throw new Error("Solo la administración puede gestionar los emails.");
}

/** Lista de alumnos con más de 14 días sin actividad. */
export const getInactiveStudents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const [{ listInactive }, { supabaseAdmin }] = await serverModules();
    return listInactive(supabaseAdmin);
  });

/** Envío manual de recordatorios desde Administración. */
export const sendInactivityReminders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z.object({ enrollmentIds: z.array(z.string().uuid()).min(1).max(200) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const [{ sendReminders }, { supabaseAdmin }] = await serverModules();
    return sendReminders(supabaseAdmin, data.enrollmentIds, siteOrigin(getRequest()));
  });

const sample = {
  name: "Marta García",
  courseTitle: "Ilustración editorial",
  courseSlug: "ilustracion-editorial",
};
type Templates = Awaited<ReturnType<typeof serverModules>>[3];
const samples = (t: Templates, siteUrl: string) => ({
  welcome: t.welcomeEmail({ name: sample.name, siteUrl }),
  // Con un código de ejemplo, para ver también la línea de descuento.
  purchase: t.purchaseEmail({
    ...sample,
    amountPaid: 44,
    discount: { code: "ACADEMIACREATIVA20", amount: 11 },
    siteUrl,
  }),
  reminder: t.reminderEmail({
    ...sample,
    daysInactive: 16,
    completedLessons: 3,
    totalLessons: 12,
    siteUrl,
  }),
});

/** Las tres plantillas con datos de ejemplo, para verlas antes de enviarlas. */
export const previewEmails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const [, , , templates] = await serverModules();
    return samples(templates, siteOrigin(getRequest()));
  });

/** Envía una plantilla de ejemplo al email indicado (por defecto, el de la cuenta que lo pide). */
export const sendTestEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z
      .object({
        kind: z.enum(["welcome", "purchase", "reminder"]),
        to: z.string().trim().email().max(254).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const [, , { sendEmail }, templates] = await serverModules();
    const email =
      data.to || (typeof context.claims.email === "string" ? context.claims.email : null);
    if (!email) throw new Error("Escribe a qué email enviar la prueba.");
    try {
      await sendEmail(email, samples(templates, siteOrigin(getRequest()))[data.kind]);
    } catch (error) {
      throw new Error(errorMessage(error));
    }
    return { to: email };
  });
