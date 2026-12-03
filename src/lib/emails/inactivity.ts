// Detección de alumnos inactivos, sin Supabase ni Resend, para poder probarla con tests.
import { canAccess } from "../payments";

export const INACTIVITY_DAYS = 14;
const DAY = 24 * 60 * 60 * 1000;

export type EnrollmentActivity = {
  enrollmentId: string;
  userId: string;
  courseId: string;
  payment_status: string;
  manual_grant: boolean;
  revoked: boolean;
  purchased_at: string;
  last_accessed_at: string | null;
  reminder_sent_at: string | null;
  /** Fecha de la última lección completada en este curso. */
  lastLessonAt: string | null;
  completedLessons: number;
  totalLessons: number;
};

export type InactiveEnrollment = EnrollmentActivity & {
  lastActivityAt: string;
  daysInactive: number;
  /** Ya se le envió un recordatorio después de su última actividad. */
  alreadyReminded: boolean;
};

/** La última actividad es la fecha más reciente entre último acceso, última lección y compra. */
export function lastActivityAt(e: EnrollmentActivity): string {
  return [e.last_accessed_at, e.lastLessonAt, e.purchased_at]
    .filter((d): d is string => !!d)
    .reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a));
}

/**
 * Compras con acceso cuya última actividad tiene más de `days` días.
 * No cuentan los accesos revocados ni los cursos ya completados.
 */
export function findInactiveEnrollments(
  rows: EnrollmentActivity[],
  now: Date,
  days = INACTIVITY_DAYS,
): InactiveEnrollment[] {
  return rows
    .filter((e) => canAccess(e))
    .filter((e) => !(e.totalLessons > 0 && e.completedLessons >= e.totalLessons))
    .map((e) => {
      const last = lastActivityAt(e);
      const idle = now.getTime() - Date.parse(last);
      return {
        ...e,
        idle,
        lastActivityAt: last,
        daysInactive: Math.floor(idle / DAY),
        alreadyReminded: !!e.reminder_sent_at && Date.parse(e.reminder_sent_at) >= Date.parse(last),
      };
    })
    .filter((e) => e.idle > days * DAY)
    .sort((a, b) => b.idle - a.idle)
    .map(({ idle: _idle, ...e }) => e);
}

/** Une compras, progreso y temario en las filas que necesita findInactiveEnrollments. */
export function buildActivityRows(
  enrollments: {
    id: string;
    user_id: string;
    course_id: string;
    payment_status: string;
    manual_grant: boolean;
    revoked: boolean;
    purchased_at: string;
    last_accessed_at: string | null;
    reminder_sent_at: string | null;
  }[],
  progress: { user_id: string; course_id: string; lesson_id: string; completed_at: string }[],
  lessons: { course_id: string; id: string }[],
): EnrollmentActivity[] {
  const lessonsByCourse = new Map<string, Set<string>>();
  for (const l of lessons) {
    const set = lessonsByCourse.get(l.course_id) ?? new Set();
    set.add(l.id);
    lessonsByCourse.set(l.course_id, set);
  }
  return enrollments.map((e) => {
    const courseLessons = lessonsByCourse.get(e.course_id) ?? new Set<string>();
    const mine = progress.filter((p) => p.user_id === e.user_id && p.course_id === e.course_id);
    // Solo cuentan lecciones que siguen existiendo, sin repetir.
    const completed = new Set(
      mine.filter((p) => courseLessons.has(p.lesson_id)).map((p) => p.lesson_id),
    );
    const lastLessonAt =
      mine
        .map((p) => p.completed_at)
        .sort()
        .at(-1) ?? null;
    return {
      enrollmentId: e.id,
      userId: e.user_id,
      courseId: e.course_id,
      payment_status: e.payment_status,
      manual_grant: e.manual_grant,
      revoked: e.revoked,
      purchased_at: e.purchased_at,
      last_accessed_at: e.last_accessed_at,
      reminder_sent_at: e.reminder_sent_at,
      lastLessonAt,
      completedLessons: completed.size,
      totalLessons: courseLessons.size,
    };
  });
}
