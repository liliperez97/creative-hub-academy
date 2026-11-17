import { useAuth } from "./auth";
import type { AcademyRole } from "./auth-state";

export type Session = { name: string; email: string; role: AcademyRole } | null;

export function useSession(): Session {
  const { account } = useAuth();
  return account
    ? {
        name: account.profile.full_name || "Creativa",
        email: account.user.email ?? "",
        role: account.role,
      }
    : null;
}
