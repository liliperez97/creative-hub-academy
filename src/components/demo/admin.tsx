import { useState } from "react";
import {
  Pencil,
  Pause,
  Play,
  Trash2,
  RotateCcw,
  Search,
  Plus,
  Save,
  X,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/site";
import {
  CATEGORIES,
  STUDENTS,
  SALES,
  eur,
  categoryLabel,
  lessonCount,
  type Course,
  type Student,
  type Category,
} from "@/lib/data";
import { StatusBadge } from "./status";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";

type Props = { courses: Course[]; setCourses: React.Dispatch<React.SetStateAction<Course[]>> };
export function DemoAdmin({ courses, setCourses }: Props) {
  const [tab, setTab] = useState("courses");
  const [deleted, setDeleted] = useState<string[]>([]);
  return (
    <>
      <div
        role="tablist"
        aria-label="Administración"
        className="my-8 flex flex-wrap gap-2 border-y py-3"
      >
        {[
          ["courses", "Cursos"],
          ["students", "Alumnado"],
          ["sales", "Métricas / Ventas"],
        ].map(([id, label]) => (
          <Button
            key={id}
            role="tab"
            aria-selected={tab === id}
            variant={tab === id ? "default" : "ghost"}
            className="rounded-full"
            onClick={() => setTab(id ?? "courses")}
          >
            {label}
          </Button>
        ))}
      </div>
      {tab === "courses" && (
        <CourseManager
          courses={courses}
          setCourses={setCourses}
          deleted={deleted}
          setDeleted={setDeleted}
        />
      )}{" "}
      {tab === "students" && <StudentManager courses={courses} />}{" "}
      {tab === "sales" && <SalesMetrics courses={courses} />}
    </>
  );
}
function CourseManager({
  courses,
  setCourses,
  deleted,
  setDeleted,
}: Props & { deleted: string[]; setDeleted: React.Dispatch<React.SetStateAction<string[]>> }) {
  const [editing, setEditing] = useState<Course | null>(null);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const status = (c: Course) => (deleted.includes(c.id) ? "eliminado" : c.status);
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setCourses((prev) =>
      prev.some((c) => c.id === editing.id)
        ? prev.map((c) =>
            c.id === editing.id ? { ...editing, updatedAt: new Date().toISOString() } : c,
          )
        : [...prev, editing],
    );
    setEditing(null);
    toast.success("Curso de muestra actualizado");
  }
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl">Catálogo de cursos.</h2>
          <p className="mt-2 text-xs text-muted-foreground">
            {courses.filter((c) => status(c) === "publicado").length} publicados ·{" "}
            {courses.filter((c) => status(c) === "pausado").length} pausados · {deleted.length}{" "}
            eliminados
          </p>
        </div>
        <Button
          variant="accent"
          className="rounded-full"
          onClick={() => {
            const base = courses[0];
            if (base)
              setEditing({
                ...base,
                id: `demo-${Date.now()}`,
                slug: `demo-${Date.now()}`,
                title: "Nuevo curso",
                description: "",
                price: 0,
                status: "pausado",
                modules: [],
                cover: base.cover,
              });
          }}
        >
          <Plus />
          Crear curso
        </Button>
      </div>
      <div className="my-6 flex flex-wrap items-center justify-between gap-3">
        <label className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <input
            aria-label="Buscar cursos"
            className="field pl-10"
            placeholder="Buscar curso"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-1">
          {[
            ["all", "Todos"],
            ["publicado", "Publicados"],
            ["pausado", "Pausados"],
            ["eliminado", "Eliminados"],
          ].map(([id, label]) => (
            <Button
              key={id}
              size="sm"
              variant={filter === id ? "secondary" : "ghost"}
              onClick={() => setFilter(id ?? "all")}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      <div className="divide-y border-y">
        {courses
          .filter(
            (c) =>
              (filter === "all" || status(c) === filter) &&
              c.title.toLowerCase().includes(query.toLowerCase()),
          )
          .map((c) => (
            <article
              key={c.id}
              className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-4 py-5 lg:grid-cols-[64px_minmax(0,1fr)_auto]"
            >
              <img src={c.cover} alt={c.title} className="size-16 rounded-lg object-cover" />
              <div className="min-w-0">
                <h3 className="text-2xl">{c.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {categoryLabel(c.category)} · {eur(c.price)} · {lessonCount(c)} lecciones
                </p>
                <p className="eyebrow mt-2 text-muted-foreground">
                  {c.students ?? 0} inscritos · Actualizado{" "}
                  {new Date(c.updatedAt ?? "2026-10-01").toLocaleDateString("es-ES")}
                </p>
              </div>
              <div className="col-span-2 flex flex-wrap items-center gap-2 lg:col-span-1">
                <StatusBadge status={status(c)} />
                {deleted.includes(c.id) ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleted((prev) => prev.filter((id) => id !== c.id))}
                  >
                    <RotateCcw />
                    Restaurar
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={`Editar ${c.title}`}
                      title="Editar curso"
                      onClick={() => setEditing(structuredClone(c))}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCourses((prev) =>
                          prev.map((x) =>
                            x.id === c.id
                              ? { ...x, status: x.status === "publicado" ? "pausado" : "publicado" }
                              : x,
                          ),
                        )
                      }
                    >
                      {c.status === "publicado" ? <Pause /> : <Play />}
                      {c.status === "publicado" ? "Pausar" : "Retomar"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Eliminar ${c.title}`}
                      title="Eliminar curso"
                      onClick={() => setConfirm(c.id)}
                    >
                      <Trash2 />
                    </Button>
                  </>
                )}
              </div>
              {confirm === c.id && (
                <div className="col-span-full flex flex-wrap items-center gap-3 border-t pt-4">
                  <p className="text-sm">¿Eliminar este curso de muestra?</p>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      setDeleted((prev) => [...prev, c.id]);
                      setConfirm(null);
                    }}
                  >
                    Eliminar
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirm(null)}>
                    Cancelar
                  </Button>
                </div>
              )}
            </article>
          ))}
      </div>
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Editar curso"
          className="fixed inset-0 z-50 overflow-y-auto bg-primary/60 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
        >
          <form
            onSubmit={save}
            className="mx-auto my-4 max-w-3xl rounded-lg bg-card p-5 shadow-card sm:p-8"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-3xl">Editar curso.</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Cerrar editor"
                onClick={() => setEditing(null)}
              >
                <X />
              </Button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm sm:col-span-2">
                Título
                <input
                  required
                  className="field"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                />
              </label>
              <label className="grid gap-2 text-sm">
                Precio (€)
                <input
                  required
                  min="0"
                  type="number"
                  step="0.01"
                  className="field"
                  value={editing.price}
                  onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                />
              </label>
              <label className="grid gap-2 text-sm">
                Categoría
                <select
                  className="field"
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as Category })}
                >
                  {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2 text-sm">
                Profesor
                <input
                  className="field"
                  value={editing.teacher}
                  onChange={(e) => setEditing({ ...editing, teacher: e.target.value })}
                />
              </label>
              <label className="grid gap-2 text-sm">
                Estado
                <select
                  className="field"
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      status: e.target.value === "publicado" ? "publicado" : "pausado",
                    })
                  }
                >
                  <option value="publicado">Publicado</option>
                  <option value="pausado">Pausado</option>
                </select>
              </label>
              <label className="grid gap-2 text-sm sm:col-span-2">
                Descripción
                <textarea
                  className="field min-h-28"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </label>
            </div>
            <h3 className="mt-8 text-2xl">Temario.</h3>
            {editing.modules.map((m, i) => (
              <section key={m.id} className="mt-4 border-t pt-4">
                <div className="flex items-center gap-2">
                  <input
                    aria-label={`Título del módulo ${i + 1}`}
                    className="field"
                    value={m.title}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        modules: editing.modules.map((x) =>
                          x.id === m.id ? { ...x, title: e.target.value } : x,
                        ),
                      })
                    }
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={i === 0}
                    aria-label={`Subir módulo ${i + 1}`}
                    onClick={() => {
                      const modules = [...editing.modules];
                      const prev = modules[i - 1];
                      if (prev) {
                        modules[i - 1] = m;
                        modules[i] = prev;
                        setEditing({ ...editing, modules });
                      }
                    }}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={i === editing.modules.length - 1}
                    aria-label={`Bajar módulo ${i + 1}`}
                    onClick={() => {
                      const modules = [...editing.modules];
                      const next = modules[i + 1];
                      if (next) {
                        modules[i + 1] = m;
                        modules[i] = next;
                        setEditing({ ...editing, modules });
                      }
                    }}
                  >
                    <ArrowDown />
                  </Button>
                </div>
                {m.lessons.map((l) => (
                  <div
                    key={l.id}
                    className="mt-3 grid grid-cols-[minmax(0,1fr)_80px] gap-2 sm:grid-cols-[minmax(0,1fr)_150px_80px]"
                  >
                    <input
                      className="field"
                      aria-label="Título de lección"
                      value={l.title}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          modules: editing.modules.map((x) =>
                            x.id === m.id
                              ? {
                                  ...x,
                                  lessons: x.lessons.map((y) =>
                                    y.id === l.id ? { ...y, title: e.target.value } : y,
                                  ),
                                }
                              : x,
                          ),
                        })
                      }
                    />
                    <select
                      aria-label="Tipo de lección"
                      className="field hidden sm:block"
                      value={l.type}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          modules: editing.modules.map((x) =>
                            x.id === m.id
                              ? {
                                  ...x,
                                  lessons: x.lessons.map((y) =>
                                    y.id === l.id
                                      ? {
                                          ...y,
                                          type:
                                            e.target.value === "texto"
                                              ? "texto"
                                              : e.target.value === "descarga"
                                                ? "descarga"
                                                : "video",
                                        }
                                      : y,
                                  ),
                                }
                              : x,
                          ),
                        })
                      }
                    >
                      <option value="video">Vídeo</option>
                      <option value="texto">Texto</option>
                      <option value="descarga">Recurso</option>
                    </select>
                    <input
                      className="field"
                      aria-label="Duración"
                      value={l.duration}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          modules: editing.modules.map((x) =>
                            x.id === m.id
                              ? {
                                  ...x,
                                  lessons: x.lessons.map((y) =>
                                    y.id === l.id ? { ...y, duration: e.target.value } : y,
                                  ),
                                }
                              : x,
                          ),
                        })
                      }
                    />
                  </div>
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  className="mt-3"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      modules: editing.modules.map((x) =>
                        x.id === m.id
                          ? {
                              ...x,
                              lessons: [
                                ...x.lessons,
                                {
                                  id: `demo-l-${Date.now()}`,
                                  title: "Nueva lección",
                                  duration: "10 min",
                                  type: "video",
                                },
                              ],
                            }
                          : x,
                      ),
                    })
                  }
                >
                  <Plus />
                  Añadir lección
                </Button>
              </section>
            ))}
            <Button
              type="button"
              variant="outline"
              className="mt-5"
              onClick={() =>
                setEditing({
                  ...editing,
                  modules: [
                    ...editing.modules,
                    { id: `demo-m-${Date.now()}`, title: "Nuevo módulo", lessons: [] },
                  ],
                })
              }
            >
              <Plus />
              Añadir módulo
            </Button>
            <div className="mt-8 flex flex-wrap justify-end gap-3 border-t pt-5">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancelar
              </Button>
              <Button variant="accent">
                <Save />
                Guardar cambios
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
function StudentManager({ courses }: { courses: Course[] }) {
  const [students, setStudents] = useState<Student[]>(() => structuredClone(STUDENTS));
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [revoked, setRevoked] = useState<string[]>([]);
  return (
    <>
      <h2 className="text-3xl">Personas que crean.</h2>
      <label className="relative mt-6 block max-w-md">
        <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
        <input
          aria-label="Buscar alumnado"
          className="field pl-10"
          placeholder="Nombre o email"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="mt-6 divide-y border-y">
        {students
          .filter((s) => (s.name + s.email).toLowerCase().includes(query.toLowerCase()))
          .map((s, i) => {
            const done = s.enrollments.reduce((n, e) => n + e.completedLessonIds.length, 0);
            return (
              <article key={s.id} className="py-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="text-2xl">{s.name}</h3>
                    <p className="mt-1 break-all text-xs text-muted-foreground">{s.email}</p>
                    <p className="eyebrow mt-2 text-muted-foreground">
                      Alta {new Date(`2026-0${7 + (i % 3)}-12`).toLocaleDateString("es-ES")} ·{" "}
                      {s.enrollments.filter((e) => e.paymentStatus === "paid").length} compras ·{" "}
                      {done} lecciones completadas
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelected(selected === s.id ? null : s.id)}
                    aria-expanded={selected === s.id}
                  >
                    {selected === s.id ? "Cerrar detalle" : "Ver detalle"}
                  </Button>
                </div>
                {selected === s.id && (
                  <section className="mt-6 border-l-2 border-accent pl-4">
                    <h4 className="text-2xl">Cursos y accesos.</h4>
                    {courses.map((c) => {
                      const e = s.enrollments.find((e) => e.courseId === c.id);
                      const key = `${s.id}-${c.id}`;
                      const active =
                        !!e &&
                        (e.paymentStatus === "paid" || e.manualGrant) &&
                        !revoked.includes(key);
                      const pct = Math.round(
                        ((e?.completedLessonIds.length ?? 0) / Math.max(1, lessonCount(c))) * 100,
                      );
                      return (
                        <div
                          key={c.id}
                          className="grid gap-3 border-b py-4 sm:grid-cols-[minmax(0,1fr)_auto]"
                        >
                          <div>
                            <p className="text-sm font-semibold">{c.title}</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <StatusBadge status={e?.paymentStatus ?? "pending"} />
                              <StatusBadge
                                status={
                                  active ? (e?.manualGrant ? "manual" : "publicado") : "revoked"
                                }
                              />
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground">
                              {e
                                ? `Compra / alta: ${new Date(e.purchasedAt).toLocaleDateString("es-ES")}`
                                : "Sin inscripción"}{" "}
                              ·{" "}
                              {e?.paymentStatus === "paid" ? eur(c.price) : "Sin cobro confirmado"}
                            </p>
                            {e && (
                              <div className="mt-3 max-w-sm">
                                <ProgressBar value={pct} />
                                <p className="mt-2 text-xs text-muted-foreground">
                                  {e.completedLessonIds.length} / {lessonCount(c)} lecciones · {pct}
                                  % · {pct === 100 ? "Completado" : "En curso"}
                                </p>
                              </div>
                            )}
                          </div>
                          <Button
                            variant="outline"
                            className="self-center justify-self-start"
                            size="sm"
                            onClick={() => {
                              if (active) setRevoked((prev) => [...prev, key]);
                              else {
                                setRevoked((prev) => prev.filter((x) => x !== key));
                                setStudents((prev) =>
                                  prev.map((x) =>
                                    x.id === s.id
                                      ? {
                                          ...x,
                                          enrollments: e
                                            ? x.enrollments.map((y) =>
                                                y.courseId === c.id
                                                  ? { ...y, manualGrant: true }
                                                  : y,
                                              )
                                            : [
                                                ...x.enrollments,
                                                {
                                                  courseId: c.id,
                                                  purchasedAt: new Date().toISOString(),
                                                  paymentStatus: "pending",
                                                  manualGrant: true,
                                                  completedLessonIds: [],
                                                },
                                              ],
                                        }
                                      : x,
                                  ),
                                );
                              }
                              toast.success(
                                active
                                  ? "Acceso de muestra retirado"
                                  : "Acceso manual de muestra concedido",
                              );
                            }}
                          >
                            {active ? <X /> : <Plus />}
                            {active ? "Quitar acceso" : "Dar acceso manual"}
                          </Button>
                        </div>
                      );
                    })}
                  </section>
                )}
              </article>
            );
          })}
      </div>
    </>
  );
}
function SalesMetrics({ courses }: { courses: Course[] }) {
  const [range, setRange] = useState(30);
  const rows = courses
    .map((c, i) => {
      const units = Math.round(
        ((SALES.find((s) => s.courseId === c.id)?.units ?? 28 - i) * range) / 30,
      );
      return { name: c.title, units, revenue: units * c.price };
    })
    .sort((a, b) => b.revenue - a.revenue);
  const revenue = rows.reduce((n, r) => n + r.revenue, 0);
  const units = rows.reduce((n, r) => n + r.units, 0);
  const timeline = Array.from({ length: 10 }, (_, i) => ({
    day: new Date(Date.UTC(2026, 9, 15) - Math.round(((9 - i) * range) / 9) * 86400000).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', timeZone: 'UTC' }),
    revenue: Math.round(revenue * (0.6 + (i % 4) * 0.24) / 9.12),
  }));
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-3xl">El pulso de la academia.</h2>
        <div className="flex gap-1">
          {[7, 30, 90].map((n) => (
            <Button
              key={n}
              size="sm"
              variant={range === n ? "default" : "outline"}
              onClick={() => setRange(n)}
            >
              {n} días
            </Button>
          ))}
        </div>
      </div>
      <p className="eyebrow mt-4 text-muted-foreground">
        Simulación del periodo · Todas las cifras y tendencias son ficticias
      </p>
      <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-7 xl:grid-cols-4">
        {[
          ["Ingresos brutos", eur(revenue), "+12,4% vs periodo anterior"],
          ["Ventas confirmadas", String(units), "+8,2% vs periodo anterior"],
          ["Nuevos alumnos", String(Math.round((92 * range) / 30)), "+16,8% vs periodo anterior"],
          ["Ticket medio", eur(units ? revenue / units : 0), "+3,9% vs periodo anterior"],
          ["Ingreso neto estimado", eur(revenue * 0.93), "Tras reembolsos y comisiones"],
          ["Reembolsos", eur(revenue * 0.025), "2,5% de la facturación"],
          ["Pagos pendientes", String(Math.round((18 * range) / 30)), "3,1% de pedidos"],
          ["Finalización media", "68%", "+5 puntos vs periodo anterior"],
        ].map(([label, value, detail]) => (
          <div key={label} className="border-t pt-4">
            <p className="eyebrow text-muted-foreground">{label}</p>
            <p className="kpi-value break-words">{value}</p>
            <p className="mt-3 text-xs text-muted-foreground">{detail}</p>
          </div>
        ))}
      </div>
      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <section className="min-w-0 border-t pt-6">
          <h3 className="text-3xl">Evolución de ingresos.</h3>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeline}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} width={50} />
                <Tooltip />
                <Line
                  dataKey="revenue"
                  name="Ingresos (€)"
                  type="monotone"
                  stroke="var(--accent)"
                  strokeWidth={3}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="min-w-0 border-t pt-6">
          <h3 className="text-3xl">Ingresos por curso.</h3>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows.slice(0, 5)}>
                <XAxis
                  dataKey="name"
                  tickFormatter={(v) => String(v).slice(0, 13)}
                  tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
                />
                <YAxis width={50} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
                <Tooltip />
                <Bar
                  dataKey="revenue"
                  name="Ingresos (€)"
                  fill="var(--accent)"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
      <section className="mt-10 border-t pt-6">
        <h3 className="text-3xl">Rendimiento del catálogo.</h3>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="eyebrow text-muted-foreground">
              <tr>
                <th className="py-3">Curso</th>
                <th>Ventas</th>
                <th>Ingresos</th>
                <th>Peso sobre total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t">
                  <td className="py-4 pr-5">{r.name}</td>
                  <td>{r.units}</td>
                  <td>{eur(r.revenue)}</td>
                  <td>{Math.round((r.revenue / Math.max(1, revenue)) * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
