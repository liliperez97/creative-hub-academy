import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { listOwnedCatalog } from "@/lib/catalog.functions";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Award,
  Download,
  PlayCircle,
  Save,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { Gate, SiteHeader, ProgressBar } from "@/components/site";
import { Button } from "@/components/ui/button";
import { lessonCount } from "@/lib/data";
import { useAccount, useCatalog, canAccess, meta } from "@/lib/academy";
import { supabase } from "@/integrations/supabase/client";
import { downloadCertificate } from "@/lib/certificates";
export const Route = createFileRoute("/_authenticated/mi-cuenta/$slug")({
  loader: async ({ params }) => {
    const catalog = await listOwnedCatalog();
    const course = catalog.find((c) => c.slug === params.slug);
    if (!course) throw notFound();
    return { course };
  },
  head: ({ loaderData }) =>
    meta(`${loaderData?.course.title ?? "Curso"} · Aula`, "Tu aula, lecciones y notas."),
  component: () => (
    <>
      <SiteHeader />
      <Gate need="alumno">
        <Player />
      </Gate>
    </>
  ),
});
function Player() {
  const { course: base } = Route.useLoaderData();
  const { data: catalog } = useCatalog();
  const course = catalog?.find((c) => c.id === base.id) ?? base;
  const { data: a } = useAccount();
  const qc = useQueryClient();
  const all = course.modules.flatMap((m) => m.lessons);
  const done = a?.progress.filter((p) => p.course_id === course.id).map((p) => p.lesson_id) ?? [];
  const [current, setCurrent] = useState(
    all.find((l) => !done.includes(l.id))?.id ?? all[0]?.id ?? "",
  );
  const [busy, setBusy] = useState(false);
  // Último acceso al curso, para detectar a quien lleva más de 14 días sin entrar.
  useEffect(() => {
    void supabase.rpc("touch_course", { p_course_id: course.id });
  }, [course.id]);
  const { data: assets = [] } = useQuery({
    queryKey: ["assets", course.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lesson_materials")
        .select("lesson_id, file_path, file_name, file_kind")
        .eq("course_id", course.id)
        .not("file_path", "is", null);
      if (error) throw error;
      return data.flatMap((m) =>
        m.file_path && m.file_name
          ? [
              {
                lesson_id: m.lesson_id,
                path: m.file_path,
                filename: m.file_name,
                kind: m.file_kind,
              },
            ]
          : [],
      );
    },
    enabled: !!a,
  });
  const asset = assets.find((x) => x.lesson_id === current);
  const { data: signed } = useQuery({
    queryKey: ["signed", asset?.path],
    enabled: !!asset,
    queryFn: async () => {
      if (!asset) return null;
      const { data, error } = await supabase.storage
        .from("course-materials")
        .createSignedUrl(asset.path, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  if (!a) return null;
  const e = a.enrollments.find((e) => e.course_id === course.id);
  if (!e || !canAccess(e))
    return (
      <div className="container-app py-20">
        <h1 className="text-5xl">Tu acceso está pendiente.</h1>
        <p className="mt-5">
          El curso se activa tras confirmar el pago o recibir acceso del administrador.
        </p>
        <Button asChild variant="accent" className="mt-6 rounded-full">
          <Link to="/cursos/$slug" params={{ slug: course.slug }}>
            Ver curso
          </Link>
        </Button>
      </div>
    );
  const lesson = all.find((l) => l.id === current);
  if (!lesson)
    return <div className="container-app py-20">Este curso todavía no tiene lecciones.</div>;
  const pct = Math.round((done.length / Math.max(1, lessonCount(course))) * 100);
  async function toggle() {
    if (!a || !lesson) return;
    setBusy(true);
    const result = done.includes(lesson.id)
      ? await supabase
          .from("lesson_progress")
          .delete()
          .eq("user_id", a.user.id)
          .eq("course_id", course.id)
          .eq("lesson_id", lesson.id)
      : await supabase
          .from("lesson_progress")
          .insert({ user_id: a.user.id, course_id: course.id, lesson_id: lesson.id });
    if (result.error) toast.error("No se pudo guardar tu progreso.");
    else await qc.invalidateQueries({ queryKey: ["account"] });
    setBusy(false);
  }
  return (
    <div className="container-app py-8">
      <Link to="/mi-cuenta" className="inline-flex gap-2 text-xs text-muted-foreground">
        <ArrowLeft className="size-4" />
        Mi aprendizaje
      </Link>
      <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,1fr)_300px]">
        <h1 className="text-4xl">{course.title}</h1>
        <div>
          <p className="mb-3 text-xs">
            {done.length} de {lessonCount(course)} lecciones · {pct}%
          </p>
          <ProgressBar value={pct} />
        </div>
      </div>
      {pct >= 100 && (
        <div className="mt-4 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between bg-mustard p-5">
          <span className="flex items-center gap-3">
            <Award />
            ¡Proyecto terminado!
          </span>
          <Button
            variant="accent"
            onClick={() => downloadCertificate(a.profile?.name ?? "Alumno", course.title)}
          >
            <Download />
            Descargar certificado
          </Button>
        </div>
      )}
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <aside className="order-2 border-y">
          {course.modules.map((m, i) => (
            <div key={m.id} className="py-4">
              <p className="eyebrow mb-3">
                {String(i + 1).padStart(2, "0")} / {m.title}
              </p>
              {m.lessons.map((l) => (
                <Button
                  key={l.id}
                  variant="ghost"
                  className={`group mb-1 grid h-auto w-full grid-cols-[auto_minmax(0,1fr)_auto] gap-2 whitespace-normal rounded-none py-3 text-left text-xs focus-visible:bg-accent focus-visible:text-accent-foreground ${current === l.id ? "bg-secondary" : ""}`}
                  onClick={() => setCurrent(l.id)}
                >
                  {done.includes(l.id) ? (
                    <CheckCircle2 className="text-accent group-hover:text-accent-foreground" />
                  ) : (
                    <Circle />
                  )}
                  <span>{l.title}</span>
                  <span className="text-[10px] text-muted-foreground group-hover:text-accent-foreground">
                    {l.duration}
                  </span>
                </Button>
              ))}
            </div>
          ))}
        </aside>
        <div className="order-1 min-w-0">
          <div className="overflow-hidden rounded-lg bg-primary text-primary-foreground">
            {lesson.type === "video" ? (
              signed ? (
                <video src={signed} controls className="aspect-video w-full" />
              ) : (
                <div className="relative aspect-video">
                  <img
                    src={course.cover}
                    alt=""
                    className="h-full w-full object-cover opacity-50"
                  />
                  <div className="absolute inset-0 grid place-content-center gap-3 text-center">
                    <PlayCircle className="mx-auto size-12" />
                    <p className="text-sm">Vídeo pendiente de publicación</p>
                  </div>
                </div>
              )
            ) : lesson.type === "texto" ? (
              <div className="min-h-64 bg-card p-8 text-card-foreground">
                <FileText className="text-accent" />
                <h2 className="mt-5 text-3xl">{lesson.title}</h2>
                <p className="mt-5 whitespace-pre-wrap leading-relaxed">
                  {lesson.body ??
                    `Observa tres referentes de ${course.title.toLowerCase()}. Anota qué decisiones visuales te interesan: composición, color y ritmo. Después, prepara tres bocetos diferentes para tu proyecto. No busques el resultado perfecto: compara alternativas y explica por qué eliges una de ellas.`}
                </p>
              </div>
            ) : (
              <div className="grid min-h-64 place-content-center gap-4 bg-card p-8 text-center text-card-foreground">
                <Download className="mx-auto text-accent" />
                <h2 className="text-3xl">{lesson.title}</h2>
                {signed ? (
                  <Button asChild variant="accent">
                    <a href={signed} download={asset?.filename}>
                      Descargar material
                    </a>
                  </Button>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Material pendiente de publicación.
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-3xl">{lesson.title}</h2>
            <Button
              disabled={busy}
              variant={done.includes(lesson.id) ? "accent" : "outline"}
              className="rounded-full"
              onClick={toggle}
            >
              <CheckCircle2 />
              {done.includes(lesson.id) ? "Completada" : "Marcar como completada"}
            </Button>
          </div>
          <form
            key={current}
            className="mt-10 border-t pt-6"
            onSubmit={async (ev) => {
              ev.preventDefault();
              const body = String(new FormData(ev.currentTarget).get("note")).trim();
              if (body.length > 10000) return;
              const { error } = await supabase.from("lesson_notes").upsert({
                user_id: a.user.id,
                course_id: course.id,
                lesson_id: current,
                body,
                updated_at: new Date().toISOString(),
              });
              if (error) toast.error("No se pudo guardar la nota.");
              else {
                toast.success("Nota guardada");
                void qc.invalidateQueries({ queryKey: ["account"] });
              }
            }}
          >
            <h3 className="text-3xl">Mis notas.</h3>
            <textarea
              name="note"
              aria-label="Nota de la lección"
              maxLength={10000}
              defaultValue={
                a.notes.find((n) => n.course_id === course.id && n.lesson_id === current)?.body ??
                ""
              }
              className="field mt-4 min-h-36"
              placeholder="Ideas, dudas, próximos pasos…"
            />
            <Button variant="outline" className="mt-3 rounded-full">
              <Save />
              Guardar nota
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
