import { describe, expect, it } from "vitest";
import { COURSES } from "../lib/data";
import { studentCourseProgress } from "../lib/student-progress";

describe("Student acquired-course progress", () => {
  it("reports actual completed lessons for the selected course only", () => {
    const base = COURSES[0];
    if (!base) throw new Error("Expected catalog fixture");
    const course = {
      ...base,
      id: "curso",
      modules: [
        {
          id: "modulo",
          title: "Módulo",
          lessons: [
            { id: "uno", title: "Uno", duration: "10 min", type: "video" as const },
            { id: "dos", title: "Dos", duration: "10 min", type: "video" as const },
          ],
        },
      ],
    };
    expect(
      studentCourseProgress(course, [
        { course_id: "curso", lesson_id: "uno" },
        { course_id: "curso", lesson_id: "uno" },
        { course_id: "otro", lesson_id: "dos" },
        { course_id: "curso", lesson_id: "eliminada" },
      ]),
    ).toEqual({ completed: 1, total: 2, percent: 50 });
  });
});
