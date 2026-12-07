import { describe, expect, it, vi } from "vitest";
import Stripe from "stripe";
import {
  buildActivityRows,
  findInactiveEnrollments,
  lastActivityAt,
  type EnrollmentActivity,
} from "@/lib/emails/inactivity";
import { resolveRecipient } from "@/lib/emails/resend.server";
import { sendOnce } from "@/lib/emails/send-once";
import {
  purchaseEmail,
  purchaseSubject,
  reminderEmail,
  welcomeEmail,
} from "@/lib/emails/templates";
import { handleStripeWebhook } from "@/lib/stripe-webhook";
import type { EnrollmentStore } from "@/lib/payments";

const NOW = new Date("2026-12-03T12:00:00Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();

const enrollment = (over: Partial<EnrollmentActivity> = {}): EnrollmentActivity => ({
  enrollmentId: "e1",
  userId: "u1",
  courseId: "c1",
  payment_status: "paid",
  manual_grant: false,
  revoked: false,
  purchased_at: daysAgo(60),
  last_accessed_at: null,
  reminder_sent_at: null,
  lastLessonAt: null,
  completedLessons: 2,
  totalLessons: 10,
  ...over,
});
const inactive = (rows: EnrollmentActivity[]) => findInactiveEnrollments(rows, NOW);

describe("detección de inactividad (más de 14 días)", () => {
  it("13 días sin actividad: todavía no", () => {
    expect(inactive([enrollment({ last_accessed_at: daysAgo(13) })])).toEqual([]);
  });

  it("justo 14 días: todavía no (tiene que ser más de 14)", () => {
    expect(inactive([enrollment({ last_accessed_at: daysAgo(14) })])).toEqual([]);
  });

  it("15 días sin actividad: sí, con los días contados", () => {
    const [e] = inactive([enrollment({ last_accessed_at: daysAgo(15) })]);
    expect(e).toMatchObject({ enrollmentId: "e1", daysInactive: 15, alreadyReminded: false });
  });

  it("nunca ha entrado: cuenta desde la fecha de compra", () => {
    expect(inactive([enrollment({ purchased_at: daysAgo(20) })])[0]?.daysInactive).toBe(20);
    expect(inactive([enrollment({ purchased_at: daysAgo(3) })])).toEqual([]);
  });

  it("una lección reciente cuenta como actividad aunque el último acceso sea antiguo", () => {
    expect(
      inactive([enrollment({ last_accessed_at: daysAgo(30), lastLessonAt: daysAgo(2) })]),
    ).toEqual([]);
  });

  it("acceso revocado: no se le escribe", () => {
    expect(inactive([enrollment({ revoked: true, last_accessed_at: daysAgo(30) })])).toEqual([]);
  });

  it("compra sin pagar: no se le escribe; acceso manual: sí", () => {
    expect(inactive([enrollment({ payment_status: "pending" })])).toEqual([]);
    expect(inactive([enrollment({ payment_status: "pending", manual_grant: true })])).toHaveLength(
      1,
    );
  });

  it("curso completado: no se le escribe", () => {
    expect(inactive([enrollment({ completedLessons: 10, totalLessons: 10 })])).toEqual([]);
  });

  it("marca si ya se le recordó después de su última actividad", () => {
    const [reminded] = inactive([
      enrollment({ last_accessed_at: daysAgo(30), reminder_sent_at: daysAgo(10) }),
    ]);
    expect(reminded?.alreadyReminded).toBe(true);
    // Volvió a entrar después del recordatorio y otra vez lleva más de 14 días: toca otro.
    const [again] = inactive([
      enrollment({ reminder_sent_at: daysAgo(40), last_accessed_at: daysAgo(20) }),
    ]);
    expect(again?.alreadyReminded).toBe(false);
  });

  it("ordena de más a menos días inactivo", () => {
    const rows = [
      enrollment({ enrollmentId: "a", last_accessed_at: daysAgo(16) }),
      enrollment({ enrollmentId: "b", last_accessed_at: daysAgo(40) }),
    ];
    expect(inactive(rows).map((e) => e.enrollmentId)).toEqual(["b", "a"]);
  });

  it("la última actividad es la fecha más reciente de las tres", () => {
    expect(
      lastActivityAt(
        enrollment({
          purchased_at: daysAgo(50),
          last_accessed_at: daysAgo(5),
          lastLessonAt: daysAgo(9),
        }),
      ),
    ).toBe(daysAgo(5));
  });
});

describe("buildActivityRows", () => {
  it("cuenta lecciones únicas que existen y la última lección del curso", () => {
    const [row] = buildActivityRows(
      [
        {
          id: "e1",
          user_id: "u1",
          course_id: "c1",
          payment_status: "paid",
          manual_grant: false,
          revoked: false,
          purchased_at: daysAgo(60),
          last_accessed_at: null,
          reminder_sent_at: null,
        },
      ],
      [
        { user_id: "u1", course_id: "c1", lesson_id: "l1", completed_at: daysAgo(30) },
        { user_id: "u1", course_id: "c1", lesson_id: "l1", completed_at: daysAgo(25) },
        { user_id: "u1", course_id: "c1", lesson_id: "borrada", completed_at: daysAgo(20) },
        { user_id: "u2", course_id: "c1", lesson_id: "l2", completed_at: daysAgo(1) },
      ],
      [
        { course_id: "c1", id: "l1" },
        { course_id: "c1", id: "l2" },
        { course_id: "c2", id: "x" },
      ],
    );
    expect(row).toMatchObject({ completedLessons: 1, totalLessons: 2, lastLessonAt: daysAgo(20) });
  });
});

describe("sendOnce", () => {
  it("envía una vez y la segunda vez no hace nada", async () => {
    let marked = false;
    const send = vi.fn(async () => undefined);
    const steps = {
      claim: async () => (marked ? null : ((marked = true), { email: "a@b.c" })),
      send,
      release: async () => {
        marked = false;
      },
    };
    expect(await sendOnce(steps)).toBe("sent");
    expect(await sendOnce(steps)).toBe("already_sent");
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("si el envío falla, quita la marca para poder reintentarlo", async () => {
    let marked = false;
    const steps = {
      claim: async () => (marked ? null : ((marked = true), {})),
      send: async () => {
        throw new Error("Resend caído");
      },
      release: async () => {
        marked = false;
      },
    };
    await expect(sendOnce(steps)).rejects.toThrow("Resend caído");
    expect(marked).toBe(false);
  });
});

describe("plantillas", () => {
  const site = "https://academia.test";

  it("confirmación: el asunto lleva el nombre del curso y el email enlaza al curso", () => {
    const email = purchaseEmail({
      name: "Marta García",
      courseTitle: "Ilustración editorial",
      courseSlug: "ilustracion-editorial",
      amountPaid: 55,
      siteUrl: site,
    });
    expect(email.subject).toBe("Ya tienes acceso a Ilustración editorial");
    expect(purchaseSubject("Motion")).toBe("Ya tienes acceso a Motion");
    expect(email.html).toContain(`href="${site}/mi-cuenta/ilustracion-editorial"`);
    expect(email.html).toContain("Hola, Marta:");
    expect(email.text).toContain(`${site}/mi-cuenta/ilustracion-editorial`);
    expect(email.text).toMatch(/55,00\s€/);
  });

  it("confirmación con código: muestra el código y lo descontado", () => {
    const email = purchaseEmail({
      name: "Marta",
      courseTitle: "Ilustración editorial",
      courseSlug: "ilustracion-editorial",
      amountPaid: 44,
      discount: { code: "BLACKFRIDAY20", amount: 11 },
      siteUrl: site,
    });
    expect(email.html).toContain("BLACKFRIDAY20");
    expect(email.text).toMatch(/Descuento: Código BLACKFRIDAY20: −11,00\s€/);
  });

  it("bienvenida: saluda por el nombre y firma Laura", () => {
    const email = welcomeEmail({ name: "Marta García", siteUrl: site });
    expect(email.html).toContain("Hola, Marta:");
    expect(email.html).toContain("Laura Martínez");
    expect(email.html.startsWith("<!doctype html>")).toBe(true);
  });

  it("recordatorio: cambia el mensaje si aún no ha empezado", () => {
    const base = {
      name: "",
      courseTitle: "Motion",
      courseSlug: "motion",
      daysInactive: 16,
      totalLessons: 8,
      siteUrl: site,
    };
    expect(reminderEmail({ ...base, completedLessons: 3 }).text).toContain("Llevas 3 de 8");
    expect(reminderEmail({ ...base, completedLessons: 0 }).text).toContain("primera lección");
    expect(reminderEmail({ ...base, completedLessons: 0 }).text.startsWith("Hola:")).toBe(true);
  });

  it("escapa el contenido para que un nombre no pueda inyectar HTML", () => {
    const email = welcomeEmail({ name: "<script>x</script>", siteUrl: site });
    expect(email.html).not.toContain("<script>");
  });
});

describe("webhook y email de confirmación", () => {
  const stripe = new Stripe("sk_test_dummy");
  const secret = "whsec_test_secret";
  const body = JSON.stringify({
    id: "evt_1",
    object: "event",
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_1",
        payment_status: "paid",
        amount_total: 5500,
        metadata: { user_id: "u1", course_id: "c1" },
      },
    },
  });
  const signed = () =>
    new Request("https://academia.test/api/stripe/webhook", {
      method: "POST",
      body,
      headers: {
        "stripe-signature": stripe.webhooks.generateTestHeaderString({ payload: body, secret }),
      },
    });
  const store: EnrollmentStore = {
    findBySession: async () => null,
    markPaid: async () => ({ id: "enr_1" }),
  };

  it("pide el email de confirmación con la compra registrada", async () => {
    const onPaid = vi.fn(async () => undefined);
    const response = await handleStripeWebhook(signed(), { stripe, secret, store, onPaid });
    expect(response.status).toBe(200);
    expect(onPaid).toHaveBeenCalledWith("enr_1");
  });

  it("si falla el email, el webhook responde 200: el acceso ya está activado", async () => {
    const response = await handleStripeWebhook(signed(), {
      stripe,
      secret,
      store,
      onPaid: async () => {
        throw new Error("Resend caído");
      },
    });
    expect(response.status).toBe(200);
  });
});

describe("resolveRecipient (modo pruebas EMAIL_TEST_TO)", () => {
  it("sin dirección de pruebas, envía al destinatario real", () => {
    expect(resolveRecipient("alumna@example.com", "Hola", "")).toEqual({
      to: "alumna@example.com",
      subject: "Hola",
    });
  });
  it("con dirección de pruebas, desvía el email y dice a quién iba", () => {
    expect(resolveRecipient("alumna@example.com", "Hola", "pruebas@example.com")).toEqual({
      to: "pruebas@example.com",
      subject: "[Prueba · para alumna@example.com] Hola",
    });
  });
  it("si el destinatario ya es la dirección de pruebas, no cambia el asunto", () => {
    expect(resolveRecipient("Pruebas@example.com", "Hola", "pruebas@example.com")).toEqual({
      to: "Pruebas@example.com",
      subject: "Hola",
    });
  });
});
