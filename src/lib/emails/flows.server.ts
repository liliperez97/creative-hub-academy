// Los tres emails de la academia, con los datos de Supabase. Solo en el servidor: recibe el
// cliente con la clave secreta, porque las marcas de envío no las puede escribir el alumno.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildActivityRows, findInactiveEnrollments } from "./inactivity";
import { sendEmail } from "./resend.server";
import { sendOnce } from "./send-once";
import { purchaseEmail, reminderEmail, welcomeEmail } from "./templates";

type DB = SupabaseClient<Database>;
const displayName = (p: { full_name: string; name: string }) => p.full_name || p.name;

/** Bienvenida: una sola vez por cuenta, gracias a profiles.welcome_email_sent_at. */
export function sendWelcome(db: DB, userId: string, siteUrl: string) {
  return sendOnce({
    claim: async () => {
      const { data, error } = await db
        .from("profiles")
        .update({ welcome_email_sent_at: new Date().toISOString() })
        .eq("id", userId)
        .is("welcome_email_sent_at", null)
        .select("email,name,full_name")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    send: async (profile) => {
      await sendEmail(profile.email, welcomeEmail({ name: displayName(profile), siteUrl }));
    },
    release: async () => {
      await db.from("profiles").update({ welcome_email_sent_at: null }).eq("id", userId);
    },
  });
}

/** Confirmación de compra: una sola vez por compra, gracias a confirmation_email_sent_at. */
export function sendPurchaseConfirmation(db: DB, enrollmentId: string, siteUrl: string) {
  return sendOnce({
    claim: async () => {
      const { data, error } = await db
        .from("enrollments")
        .update({ confirmation_email_sent_at: new Date().toISOString() })
        .eq("id", enrollmentId)
        .eq("payment_status", "paid")
        .is("confirmation_email_sent_at", null)
        .select("user_id,course_id,amount_paid,discount_code,discount_amount")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    send: async (enrollment) => {
      const [profile, course] = await Promise.all([
        db.from("profiles").select("email,name,full_name").eq("id", enrollment.user_id).single(),
        db.from("courses").select("title,slug").eq("id", enrollment.course_id).single(),
      ]);
      if (profile.error) throw profile.error;
      if (course.error) throw course.error;
      await sendEmail(
        profile.data.email,
        purchaseEmail({
          name: displayName(profile.data),
          courseTitle: course.data.title,
          courseSlug: course.data.slug,
          amountPaid: enrollment.amount_paid,
          discount: enrollment.discount_code
            ? { code: enrollment.discount_code, amount: enrollment.discount_amount }
            : null,
          siteUrl,
        }),
      );
    },
    release: async () => {
      await db
        .from("enrollments")
        .update({ confirmation_email_sent_at: null })
        .eq("id", enrollmentId);
    },
  });
}

/** Alumnos con más de 14 días sin actividad, con su nombre, email y curso. */
export async function listInactive(db: DB, now = new Date()) {
  const [enrollments, progress, lessons, profiles, courses, admins] = await Promise.all([
    db.from("enrollments").select("*"),
    db.from("lesson_progress").select("user_id,course_id,lesson_id,completed_at"),
    db.from("lessons").select("course_id,id"),
    db.from("profiles").select("id,email,name,full_name"),
    db.from("courses").select("id,title,slug"),
    db.from("user_roles").select("user_id").eq("role", "admin"),
  ]);
  for (const r of [enrollments, progress, lessons, profiles, courses, admins])
    if (r.error) throw r.error;

  // Las cuentas de administración no reciben recordatorios.
  const adminIds = new Set(admins.data!.map((a) => a.user_id));
  const rows = buildActivityRows(
    enrollments.data!.filter((e) => !adminIds.has(e.user_id)),
    progress.data!,
    lessons.data!,
  );
  const profileById = new Map(profiles.data!.map((p) => [p.id, p]));
  const courseById = new Map(courses.data!.map((c) => [c.id, c]));
  return findInactiveEnrollments(rows, now).flatMap((e) => {
    const profile = profileById.get(e.userId);
    const course = courseById.get(e.courseId);
    if (!profile || !course) return [];
    return [
      {
        ...e,
        studentName: displayName(profile),
        email: profile.email,
        courseTitle: course.title,
        courseSlug: course.slug,
      },
    ];
  });
}

/**
 * Envía el recordatorio a las compras indicadas, solo si siguen inactivas en este momento.
 * Cada envío se apunta en reminder_sent_at.
 */
export async function sendReminders(db: DB, enrollmentIds: string[], siteUrl: string) {
  const wanted = new Set(enrollmentIds);
  const targets = (await listInactive(db)).filter((e) => wanted.has(e.enrollmentId));
  const sent: string[] = [];
  const failed: { enrollmentId: string; error: string }[] = [];
  for (const e of targets) {
    try {
      await sendEmail(
        e.email,
        reminderEmail({
          name: e.studentName,
          courseTitle: e.courseTitle,
          courseSlug: e.courseSlug,
          daysInactive: e.daysInactive,
          completedLessons: e.completedLessons,
          totalLessons: e.totalLessons,
          siteUrl,
        }),
      );
      await db
        .from("enrollments")
        .update({ reminder_sent_at: new Date().toISOString() })
        .eq("id", e.enrollmentId);
      sent.push(e.enrollmentId);
    } catch (error) {
      failed.push({
        enrollmentId: e.enrollmentId,
        error: error instanceof Error ? error.message : "Error desconocido",
      });
    }
  }
  return { sent, failed, skipped: enrollmentIds.length - targets.length };
}
