import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Award, ArrowUpRight, Download, Save, Send, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { PageShell, Gate, ProgressBar } from "@/components/site";
import { Button } from "@/components/ui/button";
import { useAccount, useCatalog, canAccess, meta } from "@/lib/academy";
import { lessonCount } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { downloadCertificate } from "@/lib/certificates";
import { SupportPanel } from "@/components/support-panel";
import { sendSupport } from "@/lib/support.functions";
export const Route = createFileRoute("/_authenticated/mi-cuenta/")({
  head: () => meta("Mi aprendizaje", "Tus cursos, notas, certificados y perfil personal."),
  component: () => (
    <PageShell>
      <Gate need="alumno">
        <Account />
      </Gate>
    </PageShell>
  ),
});
function Account() {
  const { data: account } = useAccount();
  const { data: courses = [], isPending: catalogPending } = useCatalog();
  const qc = useQueryClient();
  const send = useServerFn(sendSupport);
  const [tab, setTab] = useState("courses");
  const [busy, setBusy] = useState(false);
  if (!account) return null;
  if (catalogPending) return <div className="container-app py-16">Cargando tus cursos…</div>;
  const owned = courses.filter((c) =>
    account.enrollments.some((e) => e.course_id === c.id && canAccess(e)),
  );
  const pct = (id: string) => {
    const c = courses.find((c) => c.id === id);
    return c
      ? Math.round(
          (account.progress.filter((p) => p.course_id === id).length /
            Math.max(1, lessonCount(c))) *
            100,
        )
      : 0;
  };
  const complete = owned.filter((c) => pct(c.id) >= 100);
  return (
    <div className="container-app py-12">
      <p className="eyebrow text-accent">Tu espacio / {account.profile?.name || "Creativa"}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
        <h1 className="text-5xl md:text-6xl">Sigue tu curiosidad.</h1>
        <p className="eyebrow text-muted-foreground">
          {owned.length} cursos / {complete.length} completados
        </p>
      </div>
      <div
        role="tablist"
        aria-label="Mi cuenta"
        className="my-8 flex flex-wrap gap-2 border-y py-3"
      >
        {[
          ["courses", "Mis cursos"],
          ["certificates", "Mis certificados"],
          ["notes", "Mis notas"],
          ["profile", "Mi perfil"],
          ["support", "Ayuda y soporte"],
        ].map(([id, l]) => (
          <Button
            role="tab"
            aria-selected={tab === id}
            variant={tab === id ? "default" : "ghost"}
            className="rounded-full text-xs"
            key={id}
            onClick={() => setTab(id ?? "courses")}
          >
            {l}
          </Button>
        ))}
      </div>
      {tab === "courses" && (
        <>
          <h2 className="text-3xl">En curso.</h2>
          <div className="mt-6 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {owned
              .filter((c) => pct(c.id) < 100)
              .map((c) => (
                <article key={c.id} className="overflow-hidden rounded-lg border">
                  <img
                    src={c.cover}
                    alt={c.title}
                    width={768}
                    height={1024}
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <div className="p-5">
                    <p className="eyebrow text-accent">{c.teacher}</p>
                    <h3 className="mt-2 text-3xl">{c.title}</h3>
                    <div className="mt-5">
                      <ProgressBar value={pct(c.id)} />
                      <p className="mt-2 text-xs text-muted-foreground">
                        {account.progress.filter((p) => p.course_id === c.id).length} de{" "}
                        {lessonCount(c)} lecciones · {pct(c.id)}%
                      </p>
                    </div>
                    <Button asChild variant="accent" className="mt-5 w-full rounded-full">
                      <Link to="/mi-cuenta/$slug" params={{ slug: c.slug }}>
                        Continuar <ArrowUpRight />
                      </Link>
                    </Button>
                  </div>
                </article>
              ))}
          </div>
          {owned.length === 0 && (
            <div className="border-b py-12">
              <BookOpen className="size-8 text-accent" />
              <h3 className="mt-4 text-3xl">Tu primer proyecto te espera.</h3>
              <p className="mt-3 text-sm text-muted-foreground">
                Los cursos aparecerán aquí al recibir acceso.
              </p>
              <Button asChild variant="accent" className="mt-5 rounded-full">
                <Link to="/">
                  Explorar cursos <ArrowUpRight />
                </Link>
              </Button>
            </div>
          )}
          <h2 className="mt-12 text-3xl">Cursos completados.</h2>
          {complete.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Un paso cada día. Aquí verás tus proyectos terminados.
            </p>
          ) : (
            complete.map((c) => (
              <div
                key={c.id}
                className="mt-4 flex flex-wrap items-center justify-between gap-4 border-b py-4"
              >
                <h3 className="text-2xl">{c.title}</h3>
                <Button asChild variant="outline">
                  <Link to="/mi-cuenta/$slug" params={{ slug: c.slug }}>
                    Repasar curso
                  </Link>
                </Button>
              </div>
            ))
          )}
        </>
      )}
      {tab === "certificates" && (
        <>
          <h2 className="text-4xl">Cada proyecto, un logro.</h2>
          {complete.length === 0 && (
            <p className="mt-5 text-muted-foreground">
              Tus certificados se desbloquean al completar todas las lecciones.
            </p>
          )}
          {complete.map((c) => (
            <div
              key={c.id}
              className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border-b py-5 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
            >
              <Award className="size-9 text-accent" />
              <div>
                <h3 className="text-2xl">{c.title}</h3>
                <p className="mt-1 text-sm">{account.profile?.name}</p>
              </div>
              <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
                <Button
                  variant="accent"
                  onClick={() => downloadCertificate(account.profile?.name ?? "Alumno", c.title)}
                >
                  <Download />
                  Descargar
                </Button>
                <Button asChild variant="outline">
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href={`https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(c.title)}&organizationName=Academia%20Creativa`}
                  >
                    LinkedIn <ArrowUpRight />
                  </a>
                </Button>
              </div>
            </div>
          ))}
        </>
      )}
      {tab === "notes" && (
        <>
          <h2 className="text-4xl">Ideas que vale la pena guardar.</h2>
          {account.notes.length === 0 && (
            <p className="mt-5 text-muted-foreground">
              Puedes escribir notas dentro de cada lección.
            </p>
          )}
          {account.notes.map((n) => {
            const c = courses.find((c) => c.id === n.course_id);
            return (
              <article key={`${n.course_id}-${n.lesson_id}`} className="mt-6 border-b pb-6">
                <p className="eyebrow text-accent">{c?.title}</p>
                <h3 className="mt-2 text-2xl">
                  {c?.modules.flatMap((m) => m.lessons).find((l) => l.id === n.lesson_id)?.title}
                </h3>
                <p className="mt-3 whitespace-pre-wrap text-sm">{n.body}</p>
                {c && (
                  <Button asChild variant="link" className="mt-3 p-0">
                    <Link to="/mi-cuenta/$slug" params={{ slug: c.slug }}>
                      Volver al curso <ArrowUpRight />
                    </Link>
                  </Button>
                )}
              </article>
            );
          })}
        </>
      )}
      {tab === "profile" && (
        <>
          <h2 className="text-4xl">Tu perfil.</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Alumno desde{" "}
            {new Date(account.profile?.created_at ?? account.user.created_at).toLocaleDateString(
              "es-ES",
            )}
          </p>
          <div className="mt-7 grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              ["Cursos activos", owned.length],
              ["Lecciones completadas", account.progress.length],
              ["Certificados", complete.length],
              ["Notas guardadas", account.notes.length],
            ].map(([label, value]) => (
              <div key={label} className="border-t pt-4">
                <p className="eyebrow text-muted-foreground">{label}</p>
                <p className="kpi-value">{value}</p>
              </div>
            ))}
          </div>
          <form
            key={account.profile?.name}
            className="mt-6 grid max-w-xl gap-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const name = String(f.get("name")).trim();
              const bio = String(f.get("bio")).trim();
              if (!name || name.length > 100 || bio.length > 1000) {
                toast.error("Revisa tu nombre y tu presentación.");
                return;
              }
              const { error } = await supabase
                .from("profiles")
                .update({ name, bio })
                .eq("id", account.user.id);
              if (error) toast.error("No se pudo guardar.");
              else {
                toast.success("Perfil actualizado");
                void qc.invalidateQueries({ queryKey: ["account"] });
              }
            }}
          >
            <label className="grid gap-2 text-sm">
              Nombre
              <input
                className="field"
                name="name"
                defaultValue={account.profile?.name}
                required
                maxLength={100}
              />
            </label>
            <label className="grid gap-2 text-sm">
              Email
              <input className="field" value={account.user.email} disabled />
            </label>
            <label className="grid gap-2 text-sm">
              Sobre ti
              <textarea
                className="field min-h-24"
                name="bio"
                maxLength={1000}
                defaultValue={account.profile?.bio}
              />
            </label>
            <Button variant="accent" className="w-fit rounded-full">
              <Save />
              Guardar perfil
            </Button>
          </form>
          <h2 className="mt-12 text-3xl">Historial de compras.</h2>
          {account.enrollments.length === 0 && (
            <p className="mt-4 text-muted-foreground">No hay compras todavía.</p>
          )}
          {account.enrollments.map((e) => (
            <div
              key={e.id}
              className="mt-4 flex flex-wrap justify-between gap-4 border-b pb-4 text-sm"
            >
              <span>{courses.find((c) => c.id === e.course_id)?.title}</span>
              <span>
                {new Date(e.purchased_at).toLocaleDateString("es-ES")} ·{" "}
                {e.manual_grant
                  ? "Acceso manual"
                  : e.payment_status === "paid"
                    ? "Pagado"
                    : "Sin pago confirmado"}
              </span>
            </div>
          ))}
        </>
      )}
      {tab === "support" && (
        <>
          <h2 className="text-4xl">Estamos al otro lado.</h2>
          <div className="mt-6 grid gap-10 md:grid-cols-2">
            <div>
              {[
                [
                  "¿Dónde encuentro mis recursos?",
                  "Entra en el curso y selecciona una lección descargable.",
                ],
                [
                  "¿Cómo consigo el certificado?",
                  "Completa todas las lecciones y descárgalo desde Mis certificados.",
                ],
                ["¿Puedo volver a las lecciones?", "Sí, mientras tengas acceso al curso."],
              ].map(([q, a]) => (
                <details key={q} className="border-b py-4">
                  <summary className="cursor-pointer font-semibold">{q}</summary>
                  <p className="mt-3 text-sm text-muted-foreground">{a}</p>
                </details>
              ))}
            </div>
            <form
              className="grid gap-4"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const f = new FormData(form);
                setBusy(true);
                try {
                  await send({
                    data: { subject: String(f.get("subject")), message: String(f.get("message")) },
                  });
                  toast.success("Incidencia guardada para el equipo de soporte.");
                  form.reset();
                  void qc.invalidateQueries({ queryKey: ["support"] });
                  void qc.invalidateQueries({ queryKey: ["support-alert"] });
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "No se pudo enviar.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              <h3 className="text-2xl">Escribe a Sara.</h3>
              <label className="grid gap-2 text-sm">
                Asunto
                <input name="subject" className="field" required maxLength={200} />
              </label>
              <label className="grid gap-2 text-sm">
                Tu incidencia
                <textarea name="message" className="field min-h-36" required maxLength={5000} />
              </label>
              <Button variant="accent" disabled={busy} className="w-fit rounded-full">
                <Send />
                {busy ? "Enviando…" : "Enviar incidencia"}
              </Button>
            </form>
          </div>
          <div className="mt-12">
            <h2 className="text-3xl">Mis incidencias.</h2>
            <SupportPanel userId={account.user.id} />
          </div>
        </>
      )}
    </div>
  );
}
