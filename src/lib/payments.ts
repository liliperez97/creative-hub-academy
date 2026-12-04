// Reglas de compra independientes de Stripe y de Supabase, para poder probarlas con tests.

/** Un alumno tiene acceso a un curso si la compra está pagada o se le dio acceso manual, y no está revocado. */
export const canAccess = (e: { payment_status: string; manual_grant: boolean; revoked: boolean }) =>
  !e.revoked && (e.payment_status === "paid" || e.manual_grant);

/**
 * Una sesión pagada da acceso al curso. Con un código del 100 % no se cobra nada y Stripe
 * la marca como "no_payment_required": también da acceso.
 */
export const isPaidSession = (s: { payment_status: string }) =>
  s.payment_status === "paid" || s.payment_status === "no_payment_required";

/** Los campos de una sesión de Stripe Checkout que necesita fulfillOrder. */
export type CheckoutSessionLike = {
  id: string;
  payment_status: string;
  amount_total: number | null;
  metadata: Record<string, string> | null;
  /** Descuento total aplicado, en céntimos. */
  total_details?: { amount_discount: number } | null;
  /** El código promocional: solo su id ("promo_…") o, si se pidió expandido, el objeto con el código. */
  discounts?: { promotion_code?: string | { code: string } | null }[] | null;
};

/** Busca en Stripe el texto de un código promocional a partir de su id. */
export type PromotionCodeLookup = (promotionCodeId: string) => Promise<string>;

/** El código promocional usado en la sesión, o null si se pagó sin código. */
export async function discountCodeOf(
  session: CheckoutSessionLike,
  lookup?: PromotionCodeLookup,
): Promise<string | null> {
  const promo = session.discounts?.find((d) => d.promotion_code)?.promotion_code;
  if (!promo) return null;
  if (typeof promo !== "string") return promo.code;
  if (!lookup) return promo;
  // Si Stripe no responde, se guarda el id: el pago no debe fallar por esto.
  return lookup(promo).catch(() => promo);
}

/** Dónde se guardan las compras. En producción es Supabase; en los tests, memoria. */
export type EnrollmentStore = {
  findBySession(sessionId: string): Promise<{ id: string } | null>;
  markPaid(input: {
    userId: string;
    courseId: string;
    sessionId: string;
    amountPaid: number;
    discountCode: string | null;
    discountAmount: number | null;
  }): Promise<{ id: string }>;
};

export type FulfillResult =
  | {
      status: "fulfilled" | "already_fulfilled";
      enrollmentId: string;
      userId: string;
      courseId: string;
    }
  | { status: "not_paid" }
  | { status: "invalid"; reason: string };

/**
 * Activa el acceso al curso de un pago confirmado.
 *
 * La llaman el webhook de Stripe y la página de éxito, así que puede ejecutarse varias veces
 * para el mismo pago (Stripe reintenta los webhooks, y el alumno puede volver antes o después
 * de que llegue). Es idempotente: si la sesión ya está registrada no vuelve a escribir nada,
 * y la escritura usa la restricción única usuario + curso, así que nunca hay dos compras.
 */
export async function fulfillOrder(
  session: CheckoutSessionLike,
  store: EnrollmentStore,
  lookupPromotionCode?: PromotionCodeLookup,
): Promise<FulfillResult> {
  const userId = session.metadata?.["user_id"];
  const courseId = session.metadata?.["course_id"];
  if (!userId || !courseId)
    return { status: "invalid", reason: "La sesión no tiene usuario o curso." };
  if (!isPaidSession(session)) return { status: "not_paid" };

  const existing = await store.findBySession(session.id);
  if (existing) return { status: "already_fulfilled", enrollmentId: existing.id, userId, courseId };

  const enrollment = await store.markPaid({
    userId,
    courseId,
    sessionId: session.id,
    amountPaid: (session.amount_total ?? 0) / 100,
    discountCode: await discountCodeOf(session, lookupPromotionCode),
    discountAmount: session.total_details?.amount_discount
      ? session.total_details.amount_discount / 100
      : null,
  });
  return { status: "fulfilled", enrollmentId: enrollment.id, userId, courseId };
}

/** Precio en euros (como está en la base de datos) a céntimos, como lo pide Stripe. */
export const toCents = (euros: number) => Math.round(euros * 100);
