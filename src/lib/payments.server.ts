// Piezas de pago que solo se ejecutan en el servidor: el cliente de Stripe y el registro
// de compras en Supabase con la clave secreta (los alumnos no pueden escribir sus compras).
import Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { EnrollmentStore, PromotionCodeLookup } from "./payments";

let stripe: Stripe | undefined;

export function getStripe(): Stripe {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) throw new Error("Falta la variable de entorno STRIPE_SECRET_KEY.");
  stripe ??= new Stripe(key);
  return stripe;
}

/** El texto de un código promocional ("BLACKFRIDAY20") a partir de su id de Stripe. */
export const lookupPromotionCode: PromotionCodeLookup = async (id) =>
  (await getStripe().promotionCodes.retrieve(id)).code;

export function supabaseEnrollmentStore(db: SupabaseClient<Database>): EnrollmentStore {
  return {
    async findBySession(sessionId) {
      const { data, error } = await db
        .from("enrollments")
        .select("id")
        .eq("stripe_session_id", sessionId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    async markPaid({ userId, courseId, sessionId, amountPaid, discountCode, discountAmount }) {
      // Una fila por alumno y curso: si ya existía (pago fallido, acceso revocado…), se actualiza.
      const { data, error } = await db
        .from("enrollments")
        .upsert(
          {
            user_id: userId,
            course_id: courseId,
            payment_status: "paid",
            revoked: false,
            stripe_session_id: sessionId,
            amount_paid: amountPaid,
            discount_code: discountCode,
            discount_amount: discountAmount,
            purchased_at: new Date().toISOString(),
          },
          { onConflict: "user_id,course_id" },
        )
        .select("id")
        .single();
      if (error) throw error;
      return data;
    },
  };
}
