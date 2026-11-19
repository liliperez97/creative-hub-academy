import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Mail, Eye, EyeOff } from "lucide-react";
import { PageShell, Logo } from "@/components/site";
import { Button } from "@/components/ui/button";
import { meta } from "@/lib/academy";
import { useAuth } from "@/lib/auth";
import { authOptions, panelForRole } from "@/lib/auth-state";
import { supabase } from "@/integrations/supabase/client";
import photo from "@/assets/pastel-login.jpg";

// ?redirect=/cursos/...: después de entrar, vuelve a esa página (por ejemplo, para comprar).
// Solo se aceptan rutas internas, para que nadie pueda usar el login para redirigir a otra web.
const safeRedirect = (value: unknown) =>
  typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : undefined;

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = safeRedirect(search["redirect"]);
    return redirect ? { redirect } : {};
  },
  head: () => meta("Acceso y registro", "Inicia sesión o crea tu cuenta en Academia Creativa."),
  component: Login,
});
function Login() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const [register, setRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!auth.loading && auth.account)
      void (redirect
        ? navigate({ href: redirect, replace: true })
        : navigate({ to: panelForRole(auth.account.role), replace: true }));
  }, [auth.loading, auth.account, navigate, redirect]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    try {
      if (register) {
        const { data: result, error: failure } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: String(data.get("full_name")).trim() },
            emailRedirectTo:
              window.location.origin +
              "/login" +
              (redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""),
          },
        });
        if (failure) {
          if (failure.code === "user_already_exists" || failure.code === "email_exists")
            throw new Error("Este email ya está registrado. Inicia sesión con tu cuenta.");
          if (failure.code === "weak_password") throw new Error("Elige una contraseña más segura.");
          if (failure.message.includes("email address is not allowed"))
            throw new Error("Usa una dirección de email válida que pueda recibir mensajes.");
          if (failure.status === 429)
            throw new Error(
              "Demasiados intentos. Espera unos minutos antes de volver a intentarlo.",
            );
          throw new Error("No se pudo crear la cuenta. Revisa los datos e inténtalo de nuevo.");
        }
        if (result.user?.identities?.length === 0)
          throw new Error("Este email ya está registrado. Inicia sesión con tu cuenta.");
        if (!result.session) {
          setMessage(
            "Revisa tu email para confirmar tu cuenta. Si ya estabas registrado, inicia sesión.",
          );
          return;
        }
      } else {
        const { error: failure } = await supabase.auth.signInWithPassword({ email, password });
        if (failure)
          throw new Error(
            failure.code === "email_not_confirmed"
              ? "Confirma tu email antes de iniciar sesión."
              : "Email o contraseña incorrectos. Inténtalo de nuevo.",
          );
      }
      const account = await queryClient.fetchQuery(authOptions);
      if (!account) throw new Error("No se ha podido comprobar tu cuenta. Inténtalo de nuevo.");
      await (redirect
        ? navigate({ href: redirect, replace: true })
        : navigate({ to: panelForRole(account.role), replace: true }));
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "No se pudo conectar. Inténtalo de nuevo.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <PageShell>
      <div className="container-app grid min-h-[75vh] gap-14 py-12 md:grid-cols-2 md:items-center">
        <div className="mx-auto w-full max-w-sm">
          <Logo />
          <p className="eyebrow mt-10 text-accent">Tu espacio creativo</p>
          <h1 className="mt-3 text-5xl">{register ? "Empieza a crear." : "Qué bueno verte."}</h1>
          {auth.loading || auth.account ? (
            <p role="status" className="mt-8">
              Cargando tu espacio…
            </p>
          ) : (
            <>
              <form onSubmit={submit} className="mt-8 grid gap-4">
                {register && (
                  <label className="grid gap-2 text-sm">
                    Nombre completo
                    <input
                      name="full_name"
                      className="field"
                      autoComplete="name"
                      required
                      maxLength={100}
                    />
                  </label>
                )}
                <label className="grid gap-2 text-sm">
                  Email
                  <div className="relative">
                    <Mail className="absolute left-3 top-3.5 size-4 text-muted-foreground" />
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="nombre@ejemplo.com"
                      className="field pl-10"
                      required
                    />
                  </div>
                </label>
                <label className="grid gap-2 text-sm">
                  Contraseña
                  <div className="relative">
                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={register ? "new-password" : "current-password"}
                      minLength={register ? 8 : undefined}
                      maxLength={128}
                      required
                      className="field pr-12"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1"
                      aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                </label>
                {(error || auth.error) && (
                  <p role="alert" className="text-sm text-destructive">
                    {error || auth.error?.message}
                  </p>
                )}
                {message && (
                  <p role="status" className="text-sm text-muted-foreground">
                    {message}
                  </p>
                )}
                <Button variant="accent" disabled={busy} className="mt-2 h-12 w-full rounded-full">
                  {busy ? "Un momento…" : register ? "Crear cuenta" : "Iniciar sesión"}
                  <ArrowUpRight />
                </Button>
              </form>
              <Button
                type="button"
                variant="link"
                className="mt-4 w-full"
                onClick={() => {
                  setRegister(!register);
                  setError("");
                  setMessage("");
                }}
              >
                {register ? "Ya tengo cuenta · Iniciar sesión" : "Crear una cuenta"}
              </Button>
            </>
          )}
        </div>
        <div className="hidden bg-secondary p-8 md:block">
          <div className="polaroid">
            <img
              src={photo}
              alt="Mesa de trabajo creativa con cuaderno y materiales en tonos pastel"
              width={1024}
              height={1280}
              className="aspect-[4/4.5] w-full object-cover"
            />
            <p className="eyebrow mt-4">Crear también es aprender a mirar.</p>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
