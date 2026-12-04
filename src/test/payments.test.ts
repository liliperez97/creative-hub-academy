import { describe, expect, it } from "vitest";
import Stripe from "stripe";
import { canAccess, fulfillOrder, toCents, type EnrollmentStore } from "@/lib/payments";
import { handleStripeWebhook } from "@/lib/stripe-webhook";

// Compras en memoria, con la misma regla que la base de datos: una fila por usuario y curso.
function memoryStore() {
  const rows = new Map<
    string,
    {
      id: string;
      sessionId: string;
      amountPaid: number;
      userId: string;
      courseId: string;
      discountCode: string | null;
      discountAmount: number | null;
    }
  >();
  let writes = 0;
  const store: EnrollmentStore = {
    async findBySession(sessionId) {
      const row = [...rows.values()].find((r) => r.sessionId === sessionId);
      return row ? { id: row.id } : null;
    },
    async markPaid(input) {
      writes++;
      const key = `${input.userId}:${input.courseId}`;
      const id = rows.get(key)?.id ?? `enr_${rows.size + 1}`;
      rows.set(key, { id, ...input });
      return { id };
    },
  };
  return { store, rows, writes: () => writes };
}

const paidSession = {
  id: "cs_test_1",
  payment_status: "paid",
  amount_total: 5900,
  metadata: { user_id: "user-1", course_id: "identidad" },
};

describe("fulfillOrder", () => {
  it("registra un pago correcto con su importe", async () => {
    const { store, rows } = memoryStore();
    const result = await fulfillOrder(paidSession, store);
    expect(result).toMatchObject({ status: "fulfilled", userId: "user-1", courseId: "identidad" });
    expect([...rows.values()]).toEqual([
      expect.objectContaining({ sessionId: "cs_test_1", amountPaid: 59 }),
    ]);
  });

  it("procesar el mismo pago dos veces no crea dos compras ni vuelve a escribir", async () => {
    const { store, rows, writes } = memoryStore();
    const first = await fulfillOrder(paidSession, store);
    const second = await fulfillOrder(paidSession, store);
    expect(second.status).toBe("already_fulfilled");
    expect(second).toMatchObject({
      enrollmentId: (first as { enrollmentId: string }).enrollmentId,
    });
    expect(rows.size).toBe(1);
    expect(writes()).toBe(1);
  });

  it("no da acceso si el pago no está confirmado", async () => {
    const { store, rows } = memoryStore();
    expect(await fulfillOrder({ ...paidSession, payment_status: "unpaid" }, store)).toEqual({
      status: "not_paid",
    });
    expect(rows.size).toBe(0);
  });

  it("guarda el código promocional y el descuento cuando Stripe lo envía expandido", async () => {
    const { store, rows } = memoryStore();
    await fulfillOrder(
      {
        ...paidSession,
        amount_total: 4720,
        total_details: { amount_discount: 1180 },
        discounts: [{ promotion_code: { code: "BLACKFRIDAY20" } }],
      },
      store,
    );
    expect([...rows.values()][0]).toMatchObject({
      amountPaid: 47.2,
      discountCode: "BLACKFRIDAY20",
      discountAmount: 11.8,
    });
  });

  it("busca el texto del código cuando el webhook solo trae su id", async () => {
    const { store, rows } = memoryStore();
    const lookups: string[] = [];
    await fulfillOrder(
      { ...paidSession, discounts: [{ promotion_code: "promo_123" }] },
      store,
      async (id) => {
        lookups.push(id);
        return "EXALUMNOS";
      },
    );
    expect(lookups).toEqual(["promo_123"]);
    expect([...rows.values()][0]).toMatchObject({ discountCode: "EXALUMNOS" });
  });

  it("si Stripe no responde al buscar el código, guarda su id y el pago sigue adelante", async () => {
    const { store, rows } = memoryStore();
    const result = await fulfillOrder(
      { ...paidSession, discounts: [{ promotion_code: "promo_123" }] },
      store,
      async () => {
        throw new Error("Stripe caído");
      },
    );
    expect(result.status).toBe("fulfilled");
    expect([...rows.values()][0]).toMatchObject({ discountCode: "promo_123" });
  });

  it("sin código, no guarda descuento", async () => {
    const { store, rows } = memoryStore();
    await fulfillOrder(paidSession, store);
    expect([...rows.values()][0]).toMatchObject({ discountCode: null, discountAmount: null });
  });

  it("un código del 100 % (sin cobro) también da acceso", async () => {
    const { store, rows } = memoryStore();
    const result = await fulfillOrder(
      {
        ...paidSession,
        payment_status: "no_payment_required",
        amount_total: 0,
        total_details: { amount_discount: 5900 },
        discounts: [{ promotion_code: { code: "REGALO" } }],
      },
      store,
    );
    expect(result.status).toBe("fulfilled");
    expect([...rows.values()][0]).toMatchObject({ amountPaid: 0, discountAmount: 59 });
  });

  it("rechaza sesiones sin usuario o curso", async () => {
    const { store, rows } = memoryStore();
    const result = await fulfillOrder({ ...paidSession, metadata: { user_id: "user-1" } }, store);
    expect(result.status).toBe("invalid");
    expect(rows.size).toBe(0);
  });
});

describe("handleStripeWebhook", () => {
  const stripe = new Stripe("sk_test_dummy");
  const secret = "whsec_test_secret";
  const event = (type: string, object: object = paidSession) =>
    JSON.stringify({ id: "evt_1", object: "event", type, data: { object } });
  const request = (body: string, signature?: string) =>
    new Request("https://academia.test/api/stripe/webhook", {
      method: "POST",
      body,
      headers: signature ? { "stripe-signature": signature } : {},
    });
  const signed = (body: string) =>
    request(body, stripe.webhooks.generateTestHeaderString({ payload: body, secret }));

  it("registra la compra con un evento firmado de pago completado", async () => {
    const { store, rows } = memoryStore();
    const response = await handleStripeWebhook(signed(event("checkout.session.completed")), {
      stripe,
      secret,
      store,
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "fulfilled" });
    expect(rows.size).toBe(1);
  });

  it("el mismo webhook repetido no duplica la compra", async () => {
    const { store, rows, writes } = memoryStore();
    const body = event("checkout.session.completed");
    await handleStripeWebhook(signed(body), { stripe, secret, store });
    const again = await handleStripeWebhook(signed(body), { stripe, secret, store });
    expect(await again.json()).toMatchObject({ status: "already_fulfilled" });
    expect(rows.size).toBe(1);
    expect(writes()).toBe(1);
  });

  it("rechaza una firma no válida sin registrar nada", async () => {
    const { store, rows } = memoryStore();
    const body = event("checkout.session.completed");
    const forged = stripe.webhooks.generateTestHeaderString({
      payload: body,
      secret: "whsec_otro",
    });
    const response = await handleStripeWebhook(request(body, forged), { stripe, secret, store });
    expect(response.status).toBe(400);
    expect(rows.size).toBe(0);
  });

  it("rechaza peticiones sin firma", async () => {
    const { store } = memoryStore();
    const response = await handleStripeWebhook(request(event("checkout.session.completed")), {
      stripe,
      secret,
      store,
    });
    expect(response.status).toBe(400);
  });

  it("ignora eventos que no son pagos", async () => {
    const { store, rows } = memoryStore();
    const response = await handleStripeWebhook(signed(event("checkout.session.expired")), {
      stripe,
      secret,
      store,
    });
    expect(response.status).toBe(200);
    expect(rows.size).toBe(0);
  });

  it("responde 500 si falla la base de datos, para que Stripe lo reintente", async () => {
    const failing: EnrollmentStore = {
      findBySession: async () => null,
      markPaid: async () => {
        throw new Error("sin conexión");
      },
    };
    const response = await handleStripeWebhook(signed(event("checkout.session.completed")), {
      stripe,
      secret,
      store: failing,
    });
    expect(response.status).toBe(500);
  });
});

describe("reglas de compra", () => {
  it("convierte euros a céntimos sin errores de redondeo", () => {
    expect(toCents(59)).toBe(5900);
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });

  it("solo da acceso con pago o acceso manual, y nunca si está revocado", () => {
    const base = { payment_status: "pending", manual_grant: false, revoked: false };
    expect(canAccess(base)).toBe(false);
    expect(canAccess({ ...base, payment_status: "paid" })).toBe(true);
    expect(canAccess({ ...base, manual_grant: true })).toBe(true);
    expect(canAccess({ ...base, payment_status: "paid", revoked: true })).toBe(false);
  });
});
