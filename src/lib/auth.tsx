import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useHydrated, useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { authOptions, loadAuthAccount } from "./auth-state";
import { sendWelcomeEmail } from "./emails.functions";

type AuthContextValue = {
  account: Awaited<ReturnType<typeof loadAuthAccount>> | undefined;
  loading: boolean;
  error: Error | null;
  recovery: boolean;
};
const AuthContext = createContext<AuthContextValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const queryClient = useQueryClient();
  const router = useRouter();
  const auth = useQuery({ ...authOptions, enabled: hydrated });
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED", "PASSWORD_RECOVERY"].includes(event)) return;
      queueMicrotask(() => {
        if (event === "SIGNED_OUT") {
          queryClient.clear();
          queryClient.setQueryData(authOptions.queryKey, null);
          void router.invalidate();
        } else {
          if (event === "PASSWORD_RECOVERY") queryClient.setQueryData(["password-recovery"], true);
          void queryClient.invalidateQueries({ queryKey: authOptions.queryKey }).then(() => {
            void router.invalidate();
            void queryClient.invalidateQueries({ queryKey: ["account"] });
          });
        }
      });
    });
    return () => subscription.unsubscribe();
  }, [queryClient, router]);
  // Bienvenida: al entrar por primera vez con la cuenta confirmada. El servidor garantiza
  // que solo se envía una vez, aunque se abra la web en varias pestañas.
  const pendingWelcome =
    auth.data?.role === "alumno" && !auth.data.profile.welcome_email_sent_at
      ? auth.data.user.id
      : null;
  useEffect(() => {
    if (pendingWelcome) void sendWelcomeEmail().catch(() => undefined);
  }, [pendingWelcome]);
  const recovery = useQuery({
    queryKey: ["password-recovery"],
    queryFn: () => false,
    initialData: false,
    enabled: false,
  });
  return (
    <AuthContext.Provider
      value={{
        account: auth.data,
        loading: !hydrated || auth.isPending || auth.isFetching,
        error: auth.error,
        recovery: recovery.data,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("AuthProvider is required");
  return auth;
}
