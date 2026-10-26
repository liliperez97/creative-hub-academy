import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Play,
  Pause,
  Volume2,
  Maximize,
  Award,
  Download,
  Save,
  Clock,
  FileText,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/site";
import { STUDENTS, eur, lessonCount, type Course } from "@/lib/data";
import { downloadCertificate } from "@/lib/certificates";
import { toast } from "sonner";
import { StatusBadge } from "./status";

export function DemoStudent({ courses }: { courses: Course[] }) {
  const [tab, setTab] = useState("courses");
  const [active, setActive] = useState<string | null>(null);
  const [current, setCurrent] = useState("");
  const [completed, setCompleted] = useState<string[]>(
    () => STUDENTS[0]?.enrollments.flatMap((e) => e.completedLessonIds) ?? [],
  );
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [playing, setPlaying] = useState(false);
  const [name, setName] = useState("Lili Pérez");
  const [bio, setBio] = useState(
    "Diseñadora freelance. Explorando nuevas formas de contar historias a través de marcas e ilustración.",
  );
  const course = courses.find((c) => c.id === active);
  const owned = courses.slice(0, 3);
  const pct = (c: Course) =>
    Math.round(
      (c.modules.flatMap((m) => m.lessons).filter((l) => completed.includes(l.id)).length /
        Math.max(1, lessonCount(c))) *
        100,
    );
  const complete = owned.filter((c) => pct(c) === 100);
  const lesson = course?.modules.flatMap((m) => m.lessons).find((l) => l.id === current);
  function open(c: Course) {
    setActive(c.id);
    setCurrent(
      c.modules.flatMap((m) => m.lessons).find((l) => !completed.includes(l.id))?.id ??
        c.modules[0]?.lessons[0]?.id ??
        "",
    );
    setPlaying(false);
  }
  return (
    <>
      <div
        role="tablist"
        aria-label="Mi cuenta"
        className="my-8 flex flex-wrap gap-2 border-y py-3"
      >
        {[
          ["courses", "Mis cursos"],
          ["certificates", "Mis certificados"],
          ["profile", "Mi perfil"],
        ].map(([id, label]) => (
          <Button
            key={id}
            role="tab"
            aria-selected={tab === id}
            variant={tab === id ? "default" : "ghost"}
            className="rounded-full"
            onClick={() => {
              setTab(id ?? "courses");
              setActive(null);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      {tab === "courses" && !course && (
        <>
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-3xl">En curso.</h2>
            <p className="eyebrow text-muted-foreground">
              {owned.length} cursos · {complete.length} completados
            </p>
          </div>
          <div className="mt-6 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {owned
              .filter((c) => pct(c) < 100)
              .map((c) => (
                <article key={c.id} className="overflow-hidden rounded-lg border bg-card">
                  <img src={c.cover} alt={c.title} className="aspect-[16/10] w-full object-cover" />
                  <div className="p-5">
                    <p className="eyebrow text-accent">Con {c.teacher}</p>
                    <h3 className="mt-2 text-3xl">{c.title}</h3>
                    <div className="mt-5">
                      <ProgressBar value={pct(c)} />
                      <p className="mt-2 text-xs text-muted-foreground">
                        {
                          completed.filter((id) =>
                            c.modules.some((m) => m.lessons.some((l) => l.id === id)),
                          ).length
                        }{" "}
                        de {lessonCount(c)} lecciones · {pct(c)}%
                      </p>
                    </div>
                    <Button
                      variant="accent"
                      className="mt-5 w-full rounded-full"
                      onClick={() => open(c)}
                    >
                      Continuar <ArrowUpRight />
                    </Button>
                  </div>
                </article>
              ))}
          </div>
          <h2 className="mt-12 text-3xl">Cursos completados.</h2>
          {complete.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Cada lección cuenta. Tus cursos terminados aparecerán aquí.
            </p>
          ) : (
            complete.map((c) => (
              <div
                key={c.id}
                className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b py-4"
              >
                <h3 className="text-2xl">{c.title}</h3>
                <Button variant="outline" onClick={() => open(c)}>
                  Repasar curso
                </Button>
              </div>
            ))
          )}
        </>
      )}
      {course && lesson && (
        <>
          <Button variant="link" className="mb-5 px-0" onClick={() => setActive(null)}>
            <ArrowLeft />
            Mis cursos
          </Button>
          <div className="grid items-end gap-5 md:grid-cols-[minmax(0,1fr)_300px]">
            <div>
              <p className="eyebrow text-accent">Tu aula / {course.teacher}</p>
              <h2 className="mt-2 text-4xl">{course.title}</h2>
            </div>
            <div>
              <p className="mb-3 text-xs">
                {
                  completed.filter((id) =>
                    course.modules.some((m) => m.lessons.some((l) => l.id === id)),
                  ).length
                }{" "}
                de {lessonCount(course)} lecciones · {pct(course)}%
              </p>
              <ProgressBar value={pct(course)} />
            </div>
          </div>
          <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0">
              <div className="demo-player">
                {lesson.type === "video" ? (
                  <>
                    <img src={course.cover} alt="Vista de la lección de muestra" />
                    <div className="absolute inset-0 grid place-content-center gap-3 text-center">
                      <Button
                        variant="secondary"
                        size="icon"
                        className="mx-auto size-16 rounded-full"
                        aria-label={playing ? "Pausar vista previa" : "Reproducir vista previa"}
                        onClick={() => setPlaying(!playing)}
                      >
                        {playing ? <Pause /> : <Play />}
                      </Button>
                      <p className="text-xs">
                        {playing
                          ? "Vista previa de muestra · Sin vídeo real"
                          : "Lección de muestra"}
                      </p>
                    </div>
                    <div className="demo-video-controls">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={playing ? "Pausar" : "Reproducir"}
                        onClick={() => setPlaying(!playing)}
                      >
                        {playing ? <Pause /> : <Play />}
                      </Button>
                      <span className="text-xs">00:00 / {lesson.duration}</span>
                      <div className="h-1 flex-1 rounded-full bg-primary-foreground/30" />
                      <Volume2 className="size-4" />
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Pantalla completa"
                        aria-label="Pantalla completa"
                        onClick={(e) => {
                          void e.currentTarget.closest(".demo-player")?.requestFullscreen();
                        }}
                      >
                        <Maximize />
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="absolute inset-0 overflow-y-auto bg-card p-6 text-card-foreground">
                    {lesson.type === "texto" ? (
                      <>
                        <FileText className="text-accent" />
                        <h3 className="mt-4 text-3xl">{lesson.title}</h3>
                        <p className="mt-4 text-sm leading-relaxed">{course.description}</p>
                        <p className="mt-4 text-sm">
                          Observa tres referentes y anota sus decisiones de composición, color y
                          ritmo. Prepara tres bocetos para tu proyecto y compara los resultados.
                        </p>
                      </>
                    ) : (
                      <div className="grid h-full place-content-center gap-4 text-center">
                        <Download className="mx-auto text-accent" />
                        <h3 className="text-3xl">{lesson.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          Recurso de muestra · Archivo pendiente
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="eyebrow flex items-center gap-2 text-muted-foreground">
                    <Clock className="size-3" />
                    {lesson.duration} ·{" "}
                    {lesson.type === "video"
                      ? "Vídeo"
                      : lesson.type === "texto"
                        ? "Lectura"
                        : "Material"}
                  </p>
                  <h3 className="mt-2 text-3xl">{lesson.title}</h3>
                </div>
                <Button
                  variant={completed.includes(lesson.id) ? "outline" : "accent"}
                  className="rounded-full"
                  onClick={() =>
                    setCompleted((prev) =>
                      prev.includes(lesson.id)
                        ? prev.filter((id) => id !== lesson.id)
                        : [...prev, lesson.id],
                    )
                  }
                >
                  <CheckCircle2 />
                  {completed.includes(lesson.id) ? "Completada" : "Marcar como completada"}
                </Button>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">{course.tagline}</p>
              <form
                className="mt-8 border-t pt-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  toast.success("Nota de muestra guardada");
                }}
              >
                <h3 className="text-2xl">Mis notas de esta lección.</h3>
                <textarea
                  aria-label="Nota de la lección"
                  className="field mt-4 min-h-28"
                  placeholder="Ideas, referencias, próximos pasos…"
                  value={notes[current] ?? ""}
                  onChange={(e) => setNotes({ ...notes, [current]: e.target.value })}
                />
                <Button variant="outline" className="mt-3 rounded-full">
                  <Save />
                  Guardar nota
                </Button>
              </form>
              {pct(course) === 100 && (
                <section className="mt-8 border-t pt-6">
                  <Award className="text-accent" />
                  <h3 className="mt-3 text-3xl">Tu proyecto, terminado.</h3>
                  <Button
                    variant="accent"
                    className="mt-4"
                    onClick={() => downloadCertificate(name, course.title)}
                  >
                    <Download />
                    Descargar certificado
                  </Button>
                </section>
              )}
            </div>
            <aside className="border-y lg:sticky lg:top-6">
              <p className="eyebrow border-b py-4">Contenido del curso</p>
              {course.modules.map((m, i) => (
                <section key={m.id} className="border-b py-4 last:border-0">
                  <p className="eyebrow mb-3">
                    {String(i + 1).padStart(2, "0")} / {m.title}
                  </p>
                  {m.lessons.map((l) => (
                    <Button
                      key={l.id}
                      variant="ghost"
                      aria-current={current === l.id ? "step" : undefined}
                      className={`mb-1 grid h-auto w-full grid-cols-[auto_minmax(0,1fr)_auto] gap-2 whitespace-normal rounded-md py-3 text-left text-xs ${current === l.id ? "bg-secondary" : ""}`}
                      onClick={() => {
                        setCurrent(l.id);
                        setPlaying(false);
                      }}
                    >
                      {completed.includes(l.id) ? (
                        <CheckCircle2 className="text-success" />
                      ) : (
                        <Circle className="text-muted-foreground" />
                      )}
                      <span>
                        {l.title}
                        <span className="mt-1 block text-[10px] text-muted-foreground">
                          {l.type === "video"
                            ? "Vídeo"
                            : l.type === "texto"
                              ? "Lectura"
                              : "Recurso"}
                        </span>
                      </span>
                      <span className="text-[10px] text-muted-foreground">{l.duration}</span>
                    </Button>
                  ))}
                </section>
              ))}
            </aside>
          </div>
        </>
      )}
      {tab === "certificates" && (
        <>
          <h2 className="text-4xl">Cada proyecto, un logro.</h2>
          {complete.length === 0 && (
            <p className="mt-5 text-muted-foreground">
              Completa todas las lecciones de un curso para desbloquear tu certificado.
            </p>
          )}
          {complete.map((c) => (
            <div
              key={c.id}
              className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b py-5"
            >
              <div>
                <Award className="text-accent" />
                <h3 className="mt-3 text-2xl">{c.title}</h3>
                <p className="mt-1 text-sm">{name}</p>
              </div>
              <Button variant="accent" onClick={() => downloadCertificate(name, c.title)}>
                <Download />
                Descargar certificado
              </Button>
            </div>
          ))}
        </>
      )}
      {tab === "profile" && (
        <>
          <div className="flex items-center gap-5">
            <div className="grid size-16 shrink-0 place-items-center rounded-full bg-accent-soft font-display text-3xl text-accent">
              {name
                .split(" ")
                .map((s) => s[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div>
              <h2 className="text-4xl">Lili Pérez.</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Alumno desde septiembre de 2026 · Cuenta de muestra
              </p>
            </div>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              ["Cursos activos", String(owned.length)],
              ["Lecciones completadas", String(completed.length)],
              ["Certificados", String(complete.length)],
              ["Notas guardadas", String(Object.values(notes).filter(Boolean).length)],
            ].map(([l, v]) => (
              <div key={l} className="border-t pt-4">
                <p className="eyebrow text-muted-foreground">{l}</p>
                <p className="kpi-value">{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 grid gap-10 md:grid-cols-2">
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                toast.success("Perfil de muestra actualizado");
              }}
            >
              <h3 className="text-3xl">Datos personales.</h3>
              <label className="grid gap-2 text-sm">
                Nombre para tus certificados
                <input
                  className="field"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="grid gap-2 text-sm">
                Email
                <input className="field" readOnly value="lucia@correo.com" />
              </label>
              <label className="grid gap-2 text-sm">
                Sobre ti
                <textarea
                  className="field min-h-24"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </label>
              <label className="grid gap-2 text-sm">
                Objetivo de aprendizaje
                <select className="field" defaultValue="portfolio">
                  <option value="portfolio">Mejorar mi portfolio</option>
                  <option value="career">Desarrollarme profesionalmente</option>
                  <option value="explore">Explorar una nueva disciplina</option>
                </select>
              </label>
              <Button variant="accent" className="w-fit rounded-full">
                <Save />
                Guardar perfil
              </Button>
            </form>
            <section className="border-t pt-5">
              <BookOpen className="text-accent" />
              <h3 className="mt-3 text-3xl">Tu recorrido.</h3>
              {owned.map((c) => (
                <div key={c.id} className="mt-5">
                  <div className="mb-2 flex justify-between gap-3 text-sm">
                    <span>{c.title}</span>
                    <span>{pct(c)}%</span>
                  </div>
                  <ProgressBar value={pct(c)} />
                </div>
              ))}
            </section>
          </div>
          <h3 className="mt-12 text-3xl">Historial de compras y accesos.</h3>
          <div className="mt-5 divide-y border-y">
            {STUDENTS[0]?.enrollments.map((e) => (
              <div
                key={e.courseId}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {courses.find((c) => c.id === e.courseId)?.title}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(e.purchasedAt).toLocaleDateString("es-ES")} ·{" "}
                    {eur(courses.find((c) => c.id === e.courseId)?.price ?? 0)}
                  </p>
                </div>
                <StatusBadge status={e.paymentStatus} />
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
