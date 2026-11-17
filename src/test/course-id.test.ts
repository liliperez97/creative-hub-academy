import { describe, expect, it } from "vitest";
import { courseTitleId } from "@/lib/course-id";

describe("Title-related course identifiers", () => {
  it("uses the course title instead of a numeric ID", () => {
    expect(courseTitleId("Identidad de marca desde cero")).toBe("identidad-de-marca-desde-cero");
  });
  it("normalizes accents and punctuation in course titles", () => {
    expect(courseTitleId("Diseño gráfico: estilo suizo")).toBe("diseno-grafico-estilo-suizo");
  });
  it("retains the title when distinguishing duplicate titles", () => {
    expect(
      courseTitleId("Ilustración editorial", ["ilustracion-editorial", "ilustracion-editorial-2"]),
    ).toBe("ilustracion-editorial-3");
  });
  it("rejects titles that cannot produce a readable identifier", () => {
    expect(() => courseTitleId("!!!")).toThrow();
  });
});
