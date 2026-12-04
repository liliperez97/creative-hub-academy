import type Stripe from "stripe";
import {
  fulfillOrder,
  type CheckoutSessionLike,
  type EnrollmentStore,
  type PromotionCodeLookup,
} from "./payments";

// Eventos que confirman un pago de Checkout. El segundo llega en métodos de pago que tardan
// en confirmarse; con tarjeta basta el primero.
const PAID_EVENTS = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
]);

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/**
 * Webhook de Stripe: la fuente de verdad de los pagos.
 * - 400 si la firma no es válida, para que nadie pueda fingir un pago.
 * - 500 si falla el registro, para que Stripe lo reintente más tarde.
 * - 200 en el resto de casos, también con eventos que no nos interesan.
 */
export async function handleStripeWebhook(
  request: Request,
  deps: {
    stripe: Stripe;
    secret: string | undefined;
    store: EnrollmentStore;
    /** Para guardar el texto del código promocional usado. */
    lookupPromotionCode?: PromotionCodeLookup;
    /** Después de registrar el pago (p. ej. el email de confirmación). Si falla, no se reintenta el webhook. */
    onPaid?: (enrollmentId: string) => Promise<unknown>;
  },
): Promise<Response> {
  const signature = request.headers.get("stripe-signature");
  if (!deps.secret) {
    console.error("[stripe] Falta la variable de entorno STRIPE_WEBHOOK_SECRET.");
    return json(500, { error: "Webhook sin configurar" });
  }
  if (!signature) return json(400, { error: "Falta la firma de Stripe" });

  let event: Stripe.Event;
  try {
    event = await deps.stripe.webhooks.constructEventAsync(
      await request.text(),
      signature,
      deps.secret,
    );
  } catch {
    return json(400, { error: "Firma no válida" });
  }

  if (!PAID_EVENTS.has(event.type)) return json(200, { received: true });

  try {
    const result = await fulfillOrder(
      event.data.object as CheckoutSessionLike,
      deps.store,
      deps.lookupPromotionCode,
    );
    if (result.status === "invalid") console.error(`[stripe] ${event.id}: ${result.reason}`);
    if ((result.status === "fulfilled" || result.status === "already_fulfilled") && deps.onPaid)
      // El acceso ya está activado: un fallo aquí se registra, pero no hace fallar el webhook.
      await deps
        .onPaid(result.enrollmentId)
        .catch((error: unknown) =>
          console.error(`[stripe] ${event.id}: falló la tarea posterior al pago`, error),
        );
    return json(200, { received: true, status: result.status });
  } catch (error) {
    console.error(`[stripe] No se pudo registrar el pago del evento ${event.id}`, error);
    return json(500, { error: "No se pudo registrar el pago" });
  }
}
