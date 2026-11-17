import { lessonCount, type Course } from "./data";

export function studentCourseProgress(
  course: Course,
  rows: { course_id: string; lesson_id: string }[],
) {
  const lessons = new Set(course.modules.flatMap((m) => m.lessons.map((l) => l.id)));
  const completed = new Set(
    rows
      .filter((p) => p.course_id === course.id && lessons.has(p.lesson_id))
      .map((p) => p.lesson_id),
  ).size;
  const total = lessonCount(course);
  return { completed, total, percent: total ? Math.round((completed / total) * 100) : 0 };
}
