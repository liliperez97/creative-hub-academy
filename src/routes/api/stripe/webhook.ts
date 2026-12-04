import { createFileRoute } from "@tanstack/react-router";

// URL que se configura en Stripe → Developers → Webhooks: <dominio>/api/stripe/webhook
// Los módulos de servidor se cargan dentro del handler para que no lleguen al navegador.
export const Route = createFileRoute("/api/stripe/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const [
          { supabaseAdmin },
          { getStripe, supabaseEnrollmentStore, lookupPromotionCode },
          { handleStripeWebhook },
          { sendPurchaseConfirmation },
          { siteOrigin },
        ] = await Promise.all([
          import("@/integrations/supabase/client.server"),
          import("@/lib/payments.server"),
          import("@/lib/stripe-webhook"),
          import("@/lib/emails/flows.server"),
          import("@/lib/emails/site-url"),
        ]);
        return handleStripeWebhook(request, {
          stripe: getStripe(),
          secret: process.env["STRIPE_WEBHOOK_SECRET"],
          store: supabaseEnrollmentStore(supabaseAdmin),
          lookupPromotionCode,
          // Email de confirmación: solo se envía una vez aunque Stripe repita el evento.
          onPaid: (enrollmentId) =>
            sendPurchaseConfirmation(supabaseAdmin, enrollmentId, siteOrigin(request)),
        });
      },
    },
  },
});
