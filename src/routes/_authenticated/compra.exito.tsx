import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { PageShell } from "@/components/site";
import { Button } from "@/components/ui/button";
import { meta } from "@/lib/academy";
import { confirmCheckout } from "@/lib/checkout.functions";

// Stripe vuelve aquí después de pagar: /compra/exito?session_id=cs_...
export const Route = createFileRoute("/_authenticated/compra/exito")({
  validateSearch: (search: Record<string, unknown>): { session_id?: string } =>
    typeof search["session_id"] === "string" ? { session_id: search["session_id"] } : {},
  head: () => meta("Tu compra", "Activando tu acceso al curso."),
  component: PurchaseResult,
});

function PurchaseResult() {
  const { session_id: sessionId } = Route.useSearch();
  const queryClient = useQueryClient();
  const result = useQuery({
    queryKey: ["checkout", sessionId],
    queryFn: () => confirmCheckout({ data: { sessionId: sessionId! } }),
    enabled: !!sessionId,
    retry: 2,
    // Mientras el banco confirma el pago, se vuelve a consultar cada 3 segundos.
    refetchInterval: (query) => (query.state.data?.state === "processing" ? 3000 : false),
  });
  const state = result.data?.state;

  // Con el acceso activado, el panel del alumno tiene que ver la compra nueva.
  useEffect(() => {
    if (state !== "active") return;
    void queryClient.invalidateQueries({ queryKey: ["account"] });
    void queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }, [state, queryClient]);

  const course = result.data;
  return (
    <PageShell>
      <section className="container-app grid min-h-[60vh] max-w-2xl content-center py-16">
        <p className="eyebrow text-accent">Tu compra</p>
        {!sessionId ? (
          <Message title="No encontramos ningún pago.">
            Si acabas de pagar, revisa tu panel de alumno: el curso aparecerá allí.
            <Actions>
              <LinkButton to="/mi-cuenta">Ir a mi cuenta</LinkButton>
            </Actions>
          </Message>
        ) : result.isPending ? (
          <p role="status" className="mt-4 flex items-center gap-3 text-4xl">
            <Loader2 className="size-8 animate-spin text-accent" />
            Activando tu acceso…
          </p>
        ) : result.isError ? (
          <Message title="No hemos podido comprobar tu pago." role="alert">
            {result.error.message} Si el cargo aparece en tu tarjeta, no pagues otra vez: vuelve a
            intentarlo en unos segundos o escríbenos desde soporte.
            <Actions>
              <Button
                variant="accent"
                className="h-12 rounded-full"
                onClick={() => void result.refetch()}
              >
                Volver a comprobar
              </Button>
            </Actions>
          </Message>
        ) : state === "active" ? (
          <Message title="¡Ya tienes acceso!">
            {course?.title
              ? `«${course.title}» ya está en tu panel.`
              : "El curso ya está en tu panel."}{" "}
            Puedes empezar ahora mismo.
            <Actions>
              {course?.slug ? (
                <Button asChild variant="accent" className="h-12 rounded-full">
                  <Link to="/mi-cuenta/$slug" params={{ slug: course.slug }}>
                    Empezar el curso <ArrowUpRight />
                  </Link>
                </Button>
              ) : (
                <LinkButton to="/mi-cuenta">Ir a mi cuenta</LinkButton>
              )}
            </Actions>
          </Message>
        ) : state === "processing" ? (
          <p role="status" className="mt-4 flex items-center gap-3 text-4xl">
            <Loader2 className="size-8 animate-spin text-accent" />
            Tu banco está confirmando el pago…
          </p>
        ) : (
          <Message title="El pago no se completó." role="alert">
            No se ha hecho ningún cargo. Puedes intentarlo de nuevo cuando quieras.
            <Actions>
              {course?.slug ? (
                <Button asChild variant="accent" className="h-12 rounded-full">
                  <Link to="/cursos/$slug" params={{ slug: course.slug }}>
                    Volver al curso
                  </Link>
                </Button>
              ) : (
                <LinkButton to="/">Ver cursos</LinkButton>
              )}
            </Actions>
          </Message>
        )}
      </section>
    </PageShell>
  );
}

function Message({
  title,
  role,
  children,
}: {
  title: string;
  role?: "alert";
  children: React.ReactNode;
}) {
  return (
    <div role={role}>
      <h1 className="mt-3 text-5xl">{title}</h1>
      <div className="mt-5 text-lg text-muted-foreground">{children}</div>
    </div>
  );
}

const Actions = ({ children }: { children: React.ReactNode }) => (
  <div className="mt-8 flex flex-wrap gap-3">{children}</div>
);

const LinkButton = ({ to, children }: { to: "/" | "/mi-cuenta"; children: React.ReactNode }) => (
  <Button asChild variant="accent" className="h-12 rounded-full">
    <Link to={to}>{children}</Link>
  </Button>
);
