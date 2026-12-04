import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canAccess, fulfillOrder, isPaidSession, toCents } from "./payments";
import { siteOrigin } from "./emails/site-url";

// Los módulos de servidor (Stripe y la clave secreta de Supabase) se cargan dentro de cada
// handler: este archivo también se incluye en el código del navegador.
const serverModules = () =>
  Promise.all([
    import("./payments.server"),
    import("@/integrations/supabase/client.server"),
    import("./emails/flows.server"),
  ]);

/** Crea la sesión de pago de Stripe Checkout para un curso y devuelve su URL. */
export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ courseId: z.string().min(1).max(100) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: course } = await context.supabase
      .from("courses")
      .select("id,title,slug,price,status")
      .eq("id", data.courseId)
      .maybeSingle();
    if (!course || course.status !== "publicado")
      throw new Error("Este curso no está disponible para comprar.");

    // Si ya tiene acceso, no se le cobra otra vez.
    const { data: enrollment } = await context.supabase
      .from("enrollments")
      .select("payment_status,manual_grant,revoked")
      .eq("user_id", context.userId)
      .eq("course_id", course.id)
      .maybeSingle();
    if (enrollment && canAccess(enrollment)) return { owned: true as const, slug: course.slug };

    const request = getRequest();
    const origin = request.headers.get("origin") ?? new URL(request.url).origin;
    const email = typeof context.claims.email === "string" ? context.claims.email : undefined;
    const [{ getStripe }] = await serverModules();
    try {
      // El precio sale de la base de datos, nunca del navegador.
      const session = await getStripe().checkout.sessions.create({
        mode: "payment",
        locale: "es",
        // Campo «Añadir código promocional». Los códigos se crean en el panel de Stripe.
        allow_promotion_codes: true,
        ...(email ? { customer_email: email } : {}),
        client_reference_id: context.userId,
        metadata: { user_id: context.userId, course_id: course.id },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "eur",
              unit_amount: toCents(Number(course.price)),
              product_data: { name: course.title },
            },
          },
        ],
        success_url: `${origin}/compra/exito?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/cursos/${course.slug}?compra=cancelada`,
      });
      if (!session.url) throw new Error("Stripe no devolvió la URL de pago.");
      return { owned: false as const, url: session.url };
    } catch (error) {
      console.error("[stripe] No se pudo crear la sesión de pago", error);
      throw new Error("No se pudo iniciar el pago. Inténtalo de nuevo en unos minutos.");
    }
  });

export type CheckoutState = "active" | "processing" | "not_completed";

/**
 * Respaldo del webhook: al volver de Stripe, la página de éxito consulta el pago a Stripe y
 * activa el acceso con la misma fulfillOrder. Así el acceso es inmediato aunque el webhook tarde.
 */
export const confirmCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z.object({ sessionId: z.string().startsWith("cs_").max(255) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const [
      { getStripe, supabaseEnrollmentStore },
      { supabaseAdmin },
      { sendPurchaseConfirmation },
    ] = await serverModules();
    let session;
    try {
      // Con el código promocional expandido, para guardar su texto sin otra consulta.
      session = await getStripe().checkout.sessions.retrieve(data.sessionId, {
        expand: ["discounts.promotion_code"],
      });
    } catch {
      throw new Error("No encontramos este pago.");
    }
    if (session.metadata?.["user_id"] !== context.userId)
      throw new Error("Este pago no pertenece a tu cuenta.");

    const { data: course } = await context.supabase
      .from("courses")
      .select("slug,title")
      .eq("id", session.metadata["course_id"] ?? "")
      .maybeSingle();
    const info = { slug: course?.slug ?? null, title: course?.title ?? null };

    if (isPaidSession(session)) {
      const result = await fulfillOrder(session, supabaseEnrollmentStore(supabaseAdmin));
      // Si el webhook aún no ha llegado, el email de confirmación sale desde aquí (una sola vez).
      if (result.status === "fulfilled" || result.status === "already_fulfilled")
        await sendPurchaseConfirmation(
          supabaseAdmin,
          result.enrollmentId,
          siteOrigin(getRequest()),
        ).catch((error: unknown) =>
          console.error("[email] Falló la confirmación de compra", error),
        );
      return { state: "active" as CheckoutState, ...info };
    }
    // "complete" sin pagar: el banco aún está confirmando. "open" o "expired": no se pagó.
    return {
      state: (session.status === "complete" ? "processing" : "not_completed") as CheckoutState,
      ...info,
    };
  });
