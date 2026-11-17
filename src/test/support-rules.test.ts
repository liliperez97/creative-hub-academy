import { describe, expect, it } from "vitest";
import { canReplyToSupport, openSupportCount } from "../lib/support-rules";
describe("Incidencias", () => {
  it("el alumno puede responder su incidencia abierta", () =>
    expect(canReplyToSupport("open", "alumno", "alumno", false)).toBe(true));
  it("el alumno no responde una incidencia ajena", () =>
    expect(canReplyToSupport("open", "otro", "alumno", false)).toBe(false));
  it("el alumno no responde una incidencia resuelta", () =>
    expect(canReplyToSupport("resolved", "alumno", "alumno", false)).toBe(false));
  it("administración puede responder", () =>
    expect(canReplyToSupport("open", "alumno", "admin", true)).toBe(true));
  it("el aviso excluye las resueltas", () =>
    expect(openSupportCount([{ status: "open" }, { status: "resolved" }, { status: "open" }])).toBe(
      2,
    ));
});
