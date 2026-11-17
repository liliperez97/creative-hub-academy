import { describe, expect, it } from "vitest";
import { resolveRole, panelForRole, mayEnterAdmin } from "@/lib/auth-state";

describe("Verified account permissions", () => {
  it("uses alumno for a student role row", () =>
    expect(resolveRole([{ role: "alumno" }])).toBe("alumno"));
  it("uses admin only when a protected admin role row exists", () =>
    expect(resolveRole([{ role: "admin" }])).toBe("admin"));
  it("does not guess a role before it is available", () => expect(() => resolveRole([])).toThrow());
  it("denies students administration", () => expect(mayEnterAdmin("alumno")).toBe(false));
  it("allows administrators administration", () => expect(mayEnterAdmin("admin")).toBe(true));
  it("sends students to their panel", () => expect(panelForRole("alumno")).toBe("/mi-cuenta"));
  it("sends administrators to their panel", () => expect(panelForRole("admin")).toBe("/admin"));
});
