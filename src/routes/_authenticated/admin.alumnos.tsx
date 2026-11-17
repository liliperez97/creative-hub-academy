import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Plus, X, Mail, ArrowUpRight, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/site";
import { StatusBadge } from "@/components/demo/status";
import { useCatalog, canAccess, meta } from "@/lib/academy";
import { SupportPanel } from "@/components/support-panel";
import { studentCourseProgress } from "@/lib/student-progress";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated/admin/alumnos")({
  head: () => meta("Administración · Alumnado", "Alumnos, cursos adquiridos, progreso y accesos."),
  component: Students,
});
function Students() {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState("courses");
  const { data: courses = [] } = useCatalog();
  const qc = useQueryClient();
  const { data, isPending, error } = useQuery({
    queryKey: ["admin-students"],
    queryFn: async () => {
      const [p, e, s, progress] = await Promise.all([
        supabase.rpc("admin_student_profiles"),
        supabase.from("enrollments").select("*"),
        supabase.from("support_submissions").select("*").order("created_at", { ascending: false }),
        supabase.from("lesson_progress").select("*"),
      ]);
      for (const x of [p, e, s, progress]) if (x.error) throw x.error;
      return {
        profiles: p.data ?? [],
        enroll: e.data ?? [],
        support: s.data ?? [],
        progress: progress.data ?? [],
      };
    },
  });
  const filtered =
    data?.profiles.filter((p) => (p.name + p.email).toLowerCase().includes(q.toLowerCase())) ?? [];
  const student = data?.profiles.find((p) => p.id === selected);
  const enrollments = data?.enroll.filter((e) => e.user_id === selected) ?? [];
  const progress = data?.progress.filter((p) => p.user_id === selected) ?? [];
  const owned = courses.filter((c) => enrollments.some((e) => e.course_id === c.id));
  const latest = progress
    .map((p) => p.completed_at)
    .sort()
    .at(-1);
  const support = data?.support.filter((s) => s.user_id === selected) ?? [];
  async function access(user: string, course: string, on: boolean) {
    const existing = data?.enroll.find((e) => e.user_id === user && e.course_id === course);
    if (!window.confirm(`${on ? "Dar" : "Quitar"} acceso a este curso?`)) return;
    const result = existing
      ? await supabase
          .from("enrollments")
          .update({ manual_grant: on, revoked: !on })
          .eq("id", existing.id)
      : await supabase.from("enrollments").insert({
          user_id: user,
          course_id: course,
          manual_grant: true,
          payment_status: "pending",
        });
    if (result.error) toast.error("No se pudo actualizar el acceso.");
    else {
      toast.success("Acceso actualizado");
      void qc.invalidateQueries();
    }
  }
  if (student)
    return (
      <div>
        <Button variant="link" className="px-0" onClick={() => setSelected(null)}>
          <ArrowLeft />
          Volver a Alumnado
        </Button>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <div className="grid size-16 shrink-0 place-items-center rounded-full bg-accent font-display text-2xl text-accent-foreground">
            {student.name
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("") || "A"}
          </div>
          <div className="min-w-0">
            <h1 className="text-4xl">{student.name || "Sin nombre"}</h1>
            <a
              className="mt-2 flex items-center gap-2 break-all text-sm text-muted-foreground"
              href={`mailto:${student.email}`}
            >
              <Mail className="size-4 shrink-0" />
              {student.email}
            </a>
          </div>
        </div>
        {student.bio && (
          <p className="mt-5 max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
            {student.bio}
          </p>
        )}
        <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
          {[
            ["Cursos adquiridos", enrollments.filter((e) => e.payment_status === "paid").length],
            ["Cursos activos", enrollments.filter(canAccess).length],
            [
              "Lecciones completadas",
              owned.reduce((n, c) => n + studentCourseProgress(c, progress).completed, 0),
            ],
            [
              "Cursos completados",
              owned.filter((c) => studentCourseProgress(c, progress).percent === 100).length,
            ],
          ].map(([label, value]) => (
            <div key={label} className="border-t pt-4">
              <p className="eyebrow text-muted-foreground">{label}</p>
              <p className="kpi-value">{value}</p>
            </div>
          ))}
        </div>
        <dl className="mt-8 grid gap-5 border-y py-5 sm:grid-cols-3">
          <div>
            <dt className="eyebrow text-muted-foreground">Fecha de alta</dt>
            <dd className="mt-2 text-sm">
              {new Date(student.created_at).toLocaleDateString("es-ES")}
            </dd>
          </div>
          <div>
            <dt className="eyebrow text-muted-foreground">Última lección completada</dt>
            <dd className="mt-2 text-sm">
              {latest ? new Date(latest).toLocaleDateString("es-ES") : "Sin actividad registrada"}
            </dd>
          </div>
          <div>
            <dt className="eyebrow text-muted-foreground">Incidencias recibidas</dt>
            <dd className="mt-2 text-sm">{support.length}</dd>
          </div>
        </dl>
        <div role="tablist" aria-label="Detalle del alumno" className="my-7 flex flex-wrap gap-2">
          {[
            ["courses", "Cursos y progreso"],
            ["access", "Gestionar accesos"],
            ["support", "Incidencias"],
          ].map(([id, label]) => (
            <Button
              key={id}
              role="tab"
              aria-selected={tab === id}
              variant={tab === id ? "default" : "ghost"}
              onClick={() => setTab(id ?? "courses")}
            >
              {label}
            </Button>
          ))}
        </div>
        {tab === "courses" && (
          <section>
            <h2 className="text-3xl">Su aprendizaje.</h2>
            {owned.length === 0 && (
              <p className="py-8 text-sm text-muted-foreground">Todavía no tiene cursos.</p>
            )}
            {owned.map((c) => {
              const e = enrollments.find((e) => e.course_id === c.id);
              const p = studentCourseProgress(c, progress);
              return (
                <article
                  key={c.id}
                  className="grid gap-5 border-b py-6 sm:grid-cols-[80px_minmax(0,1fr)]"
                >
                  <img
                    className="aspect-square w-20 rounded-lg object-cover"
                    src={c.cover}
                    alt={c.title}
                  />
                  <div className="min-w-0">
                    <h3 className="text-2xl">{c.title}</h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <StatusBadge status={e?.payment_status ?? "pending"} />
                      <StatusBadge
                        status={
                          e && canAccess(e) ? (e.manual_grant ? "manual" : "publicado") : "revoked"
                        }
                      />
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">
                      {e
                        ? `Inscripción: ${new Date(e.purchased_at).toLocaleDateString("es-ES")}`
                        : ""}
                    </p>
                    <div className="mt-4 max-w-xl">
                      <div className="mb-2 flex justify-between gap-3 text-xs">
                        <span>
                          {p.completed} de {p.total} lecciones
                        </span>
                        <b>{p.percent}%</b>
                      </div>
                      <ProgressBar value={p.percent} />
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
        {tab === "access" && (
          <section>
            <h2 className="text-3xl">Acceso por curso.</h2>
            {courses.map((c) => {
              const e = enrollments.find((e) => e.course_id === c.id);
              const active = !!e && canAccess(e);
              return (
                <div key={c.id} className="flex items-center justify-between gap-4 border-b py-4">
                  <div className="min-w-0">
                    <h3 className="text-xl">{c.title}</h3>
                    <p className="eyebrow mt-2 text-muted-foreground">
                      {active ? "Activo" : "Sin acceso"}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`${active ? "Quitar" : "Dar"} acceso a ${c.title}`}
                    title={active ? "Quitar acceso" : "Dar acceso"}
                    onClick={() => access(student.id, c.id, !active)}
                  >
                    {active ? <X /> : <Plus />}
                  </Button>
                </div>
              );
            })}
          </section>
        )}
        {tab === "support" && (
          <section>
            <h2 className="text-3xl">Incidencias.</h2>
            <SupportPanel admin userId={student.id} names={{ [student.id]: student.email }} />
          </section>
        )}
      </div>
    );
  return (
    <div>
      <p className="eyebrow text-muted-foreground">Administración / Personas</p>
      <h1 className="mt-3 text-5xl">Alumnado.</h1>
      <label className="relative mt-7 block max-w-md">
        <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
        <input
          className="field pl-10"
          aria-label="Buscar alumnado"
          placeholder="Buscar por nombre o email"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <div className="mt-8 divide-y border-y">
        {isPending && <p className="py-8">Cargando alumnado…</p>}
        {error && <p className="py-8 text-destructive">No se pudo cargar el alumnado.</p>}
        {!isPending && !error && filtered.length === 0 && (
          <p className="py-8 text-muted-foreground">Todavía no hay alumnos que coincidan.</p>
        )}
        {filtered.map((p) => (
          <div
            key={p.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-5 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
          >
            <div className="min-w-0">
              <h3 className="text-2xl">{p.name || "Sin nombre"}</h3>
              <p className="mt-1 truncate text-xs text-muted-foreground">{p.email}</p>
            </div>
            <div className="hidden text-right sm:block">
              <p className="text-xs">
                {data?.enroll.filter((e) => e.user_id === p.id && canAccess(e)).length} cursos
                activos
              </p>
              <p className="eyebrow mt-2 text-muted-foreground">
                Alta {new Date(p.created_at).toLocaleDateString("es-ES")}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelected(p.id);
                setTab("courses");
                window.scrollTo({ top: 0 });
              }}
            >
              Detalle <ArrowUpRight />
            </Button>
          </div>
        ))}
      </div>
      <section className="mt-12">
        <p className="eyebrow text-muted-foreground">Soporte / Sara</p>
        <h2 className="mt-3 text-4xl">Incidencias recibidas.</h2>
        <SupportPanel
          admin
          names={Object.fromEntries((data?.profiles ?? []).map((p) => [p.id, p.email]))}
        />
      </section>
    </div>
  );
}
