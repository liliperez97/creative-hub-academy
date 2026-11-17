import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { saveCourse } from "@/lib/catalog.functions";
import { courseTitleId } from "@/lib/course-id";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Upload, GripVertical, Save, ArrowUp, ArrowDown } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { useCatalog, meta } from "@/lib/academy";
import { CATEGORIES, type Course, type Module, type Category, type LessonType } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated/admin/cursos/$id")({
  head: () =>
    meta("Administración · Editor de curso", "Edita el contenido, módulos y recursos de un curso."),
  component: Editor,
});
function Editor() {
  const { id } = Route.useParams();
  const { data: courses, isPending } = useCatalog();
  if (isPending) return <p>Cargando curso…</p>;
  return <EditorForm key={id} base={courses?.find((c) => c.id === id)} />;
}
function EditorForm({ base }: { base: Course | undefined }) {
  const qc = useQueryClient();
  const saveFn = useServerFn(saveCourse);
  const [title, setTitle] = useState(base?.title ?? "");
  const [description, setDescription] = useState(base?.description ?? "");
  const [price, setPrice] = useState(base?.price ?? 0);
  const [category, setCategory] = useState<Category>(base?.category ?? "diseno");
  const [modules, setModules] = useState<Module[]>(base?.modules ?? []);
  const [drag, setDrag] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState<Record<string, File>>({});
  const uid = () => crypto.randomUUID();
  function update(mid: string, fn: (m: Module) => Module) {
    setModules((ms) => ms.map((m) => (m.id === mid ? fn(m) : m)));
  }
  function move(mid: string, delta: number) {
    setModules((ms) => {
      const next = [...ms];
      const index = next.findIndex((m) => m.id === mid);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= next.length) return ms;
      const a = next[index];
      const b = next[target];
      if (!a || !b) return ms;
      next[index] = b;
      next[target] = a;
      return next;
    });
  }
  async function save() {
    const schema = z.object({
      title: z.string().trim().min(1).max(200),
      description: z.string().trim().max(10000),
      price: z.number().min(0).max(100000),
      modules: z.array(
        z.object({
          id: z.string(),
          title: z.string().trim().min(1).max(200),
          lessons: z.array(
            z.object({
              id: z.string(),
              title: z.string().trim().min(1).max(200),
              duration: z.string().max(40),
              type: z.enum(["video", "texto", "descarga"]),
              body: z.string().max(10000).optional(),
            }),
          ),
        }),
      ),
    });
    const parsed = schema.safeParse({ title, description, price, modules });
    if (!parsed.success) {
      toast.error("Revisa los títulos, precio y lecciones antes de guardar.");
      return;
    }
    setBusy(true);
    try {
      const cid =
        base?.id ??
        courseTitleId(
          title,
          qc
            .getQueriesData<Course[]>({ queryKey: ["catalog"] })
            .flatMap(([, items]) => items ?? [])
            .flatMap((c) => [c.id, c.slug]),
        );
      const slug = base?.slug ?? cid;
      await saveFn({
        data: {
          id: cid,
          slug,
          isNew: !base,
          category,
          status: base?.status ?? "pausado",
          ...parsed.data,
          teacher: base?.teacher ?? "Laura Martínez",
          tagline: base?.tagline ?? description.slice(0, 150),
          deliverables: base?.deliverables ?? [],
        },
      });
      for (const [lessonId, file] of Object.entries(files)) {
        const path = `${cid}/${lessonId}/${uid()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error: uploadError } = await supabase.storage
          .from("course-materials")
          .upload(path, file);
        if (uploadError) throw uploadError;
        const { error: assetError } = await supabase.from("lesson_materials").upsert({
          course_id: cid,
          lesson_id: lessonId,
          file_path: path,
          file_name: file.name,
          file_kind: file.type.startsWith("video/") ? "video" : "descarga",
        });
        if (assetError) throw assetError;
      }
      toast.success("Curso y materiales guardados");
      setFiles({});
      await qc.invalidateQueries({ queryKey: ["catalog"] });
    } catch {
      toast.error("No se pudo guardar todo el curso. Revisa los archivos e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <Link to="/admin" className="eyebrow text-muted-foreground">
        ← Volver al catálogo
      </Link>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h1 className="text-4xl">{base ? "Editar curso." : "Nuevo proyecto."}</h1>
        <Button variant="accent" disabled={busy} onClick={save}>
          <Save />
          {busy ? "Guardando…" : "Guardar"}
        </Button>
      </div>
      <div className="mt-8 grid gap-5 border-y py-7">
        <label className="grid gap-2 text-sm">
          Título
          <input
            className="field"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm">
          Descripción
          <textarea
            className="field min-h-32"
            value={description}
            maxLength={10000}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm">
            Precio (€)
            <input
              className="field"
              type="number"
              min={0}
              max={100000}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
            />
          </label>
          <label className="grid gap-2 text-sm">
            Categoría
            <select
              className="field"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
            >
              {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="mt-8 flex items-center justify-between gap-3">
        <h2 className="text-3xl">Temario.</h2>
        <Button
          variant="outline"
          onClick={() =>
            setModules([
              ...modules,
              { id: uid(), title: `Módulo ${modules.length + 1}`, lessons: [] },
            ])
          }
        >
          <Plus />
          Módulo
        </Button>
      </div>
      <div className="mt-5 space-y-5">
        {modules.map((m, i) => (
          <div
            key={m.id}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (!drag) return;
              const index = modules.findIndex((x) => x.id === drag);
              if (index < 0) return;
              const copy = [...modules];
              const [item] = copy.splice(index, 1);
              if (item) {
                copy.splice(i, 0, item);
                setModules(copy);
              }
              setDrag(null);
            }}
            className="border-t-2 border-foreground pt-5"
          >
            <div className="flex items-center gap-2">
              <span
                draggable
                onDragStart={() => setDrag(m.id)}
                title="Arrastrar módulo"
                className="cursor-grab"
              >
                <GripVertical className="size-4" />
              </span>
              <input
                aria-label="Título del módulo"
                className="field min-w-0 font-semibold"
                value={m.title}
                maxLength={200}
                onChange={(e) => update(m.id, (x) => ({ ...x, title: e.target.value }))}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Subir módulo"
                onClick={() => move(m.id, -1)}
                disabled={i === 0}
              >
                <ArrowUp />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Bajar módulo"
                onClick={() => move(m.id, 1)}
                disabled={i === modules.length - 1}
              >
                <ArrowDown />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Eliminar módulo"
                onClick={() => {
                  if (window.confirm("¿Eliminar este módulo y sus lecciones?"))
                    setModules(modules.filter((x) => x.id !== m.id));
                }}
              >
                <Trash2 />
              </Button>
            </div>
            {m.lessons.map((l) => (
              <div key={l.id} className="mt-4 grid gap-3 border-l-2 border-secondary pl-4">
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_160px_80px_auto]">
                  <input
                    aria-label="Título de la lección"
                    className="field"
                    value={l.title}
                    maxLength={200}
                    onChange={(e) =>
                      update(m.id, (x) => ({
                        ...x,
                        lessons: x.lessons.map((y) =>
                          y.id === l.id ? { ...y, title: e.target.value } : y,
                        ),
                      }))
                    }
                  />
                  <select
                    aria-label="Tipo de contenido"
                    className="field"
                    value={l.type}
                    onChange={(e) =>
                      update(m.id, (x) => ({
                        ...x,
                        lessons: x.lessons.map((y) =>
                          y.id === l.id ? { ...y, type: e.target.value as LessonType } : y,
                        ),
                      }))
                    }
                  >
                    <option value="video">Vídeo</option>
                    <option value="texto">Texto</option>
                    <option value="descarga">Descarga</option>
                  </select>
                  <input
                    aria-label="Duración"
                    className="field"
                    value={l.duration}
                    maxLength={40}
                    onChange={(e) =>
                      update(m.id, (x) => ({
                        ...x,
                        lessons: x.lessons.map((y) =>
                          y.id === l.id ? { ...y, duration: e.target.value } : y,
                        ),
                      }))
                    }
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Eliminar lección"
                    onClick={() =>
                      update(m.id, (x) => ({
                        ...x,
                        lessons: x.lessons.filter((y) => y.id !== l.id),
                      }))
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
                {l.type === "texto" ? (
                  <textarea
                    aria-label="Texto de la lección"
                    className="field min-h-24"
                    maxLength={10000}
                    value={l.body ?? ""}
                    onChange={(e) =>
                      update(m.id, (x) => ({
                        ...x,
                        lessons: x.lessons.map((y) =>
                          y.id === l.id ? { ...y, body: e.target.value } : y,
                        ),
                      }))
                    }
                  />
                ) : (
                  <label className="flex cursor-pointer items-center gap-2 text-xs">
                    <Upload className="size-4" />
                    <span>{files[l.id]?.name ?? "Seleccionar archivo (máximo 50 MB)"}</span>
                    <input
                      type="file"
                      className="max-w-48 text-xs"
                      accept={l.type === "video" ? "video/*" : ".pdf,.zip,.png,.jpg,.svg,.txt"}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        if (f.size > 50 * 1024 * 1024) {
                          toast.error("El archivo supera 50 MB.");
                          return;
                        }
                        setFiles({ ...files, [l.id]: f });
                      }}
                    />
                  </label>
                )}
              </div>
            ))}
            <Button
              variant="accent"
              className="mt-3 text-xs"
              onClick={() =>
                update(m.id, (x) => ({
                  ...x,
                  lessons: [
                    ...x.lessons,
                    { id: uid(), title: "Nueva lección", type: "video", duration: "10 min" },
                  ],
                }))
              }
            >
              <Plus />
              Añadir lección
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
