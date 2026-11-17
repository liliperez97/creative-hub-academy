import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type AcademyRole = "alumno" | "admin";
export function resolveRole(rows: { role: AcademyRole }[]): AcademyRole {
  if (rows.some((row) => row.role === "admin")) return "admin";
  if (rows.some((row) => row.role === "alumno")) return "alumno";
  throw new Error("No se ha podido verificar el rol de tu cuenta.");
}
export function panelForRole(role: AcademyRole) {
  return role === "admin" ? ("/admin" as const) : ("/mi-cuenta" as const);
}
export function mayEnterAdmin(role: AcademyRole) {
  return role === "admin";
}
export async function loadAuthAccount() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (!user) {
    if (error && error.name !== "AuthSessionMissingError")
      throw new Error("No se ha podido comprobar tu sesión.");
    return null;
  }
  if (error) throw error;
  const [profile, roles] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);
  if (profile.error || roles.error)
    throw new Error("No se ha podido cargar tu perfil. Inténtalo de nuevo.");
  return { user, profile: profile.data, role: resolveRole(roles.data ?? []) };
}
export const authOptions = queryOptions({
  queryKey: ["auth"],
  retry: false,
  staleTime: 0,
  queryFn: loadAuthAccount,
});
