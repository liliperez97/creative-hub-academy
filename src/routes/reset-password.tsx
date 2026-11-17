import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageShell } from "@/components/site";
import { Button } from "@/components/ui/button";
import { meta } from "@/lib/academy";
import { useAuth } from "@/lib/auth";
export const Route = createFileRoute("/reset-password")({
  head: () => meta("Nueva contraseña", "Establece una nueva contraseña para tu cuenta."),
  component: Reset,
});
function Reset() {
  const auth = useAuth();
  const [hashRecovery, setRecovery] = useState(false);
  const recovery = hashRecovery || auth.recovery;
  const [message, setMessage] = useState("");
  useEffect(() => {
    setRecovery(window.location.hash.includes("type=recovery"));
  }, []);
  return (
    <PageShell>
      <form
        className="container-app max-w-md py-20"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const password = String(f.get("password"));
          if (password.length < 8 || password.length > 128) {
            setMessage("Usa entre 8 y 128 caracteres.");
            return;
          }
          const { error } = await supabase.auth.updateUser({ password });
          setMessage(
            error
              ? "No se ha podido cambiar la contraseña. Solicita un nuevo enlace."
              : "Contraseña actualizada. Ya puedes iniciar sesión.",
          );
        }}
      >
        <h1 className="text-5xl">Nueva contraseña.</h1>
        {recovery ? (
          <>
            <label className="mt-8 grid gap-2">
              Contraseña
              <input
                name="password"
                type="password"
                className="field"
                minLength={8}
                maxLength={128}
                required
              />
            </label>
            <Button variant="accent" className="mt-5 rounded-full">
              Guardar contraseña
            </Button>
          </>
        ) : (
          <p className="mt-5">Abre el enlace de recuperación que recibiste por email.</p>
        )}
        <p role="status" className="mt-5">
          {message}
        </p>
        <Link to="/login" className="mt-5 block underline">
          Volver a iniciar sesión
        </Link>
      </form>
    </PageShell>
  );
}
