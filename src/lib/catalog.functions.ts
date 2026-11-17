import { createServerFn } from "@tanstack/react-start";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";
import { type Course, type Module, type LessonType, COURSES, courseCover } from "./data";
import { isAdmin } from "./roles";

type Db = SupabaseClient<Database>;
type CourseRow = Database["public"]["Tables"]["courses"]["Row"];
type SectionRow = Database["public"]["Tables"]["course_sections"]["Row"];
type LessonRow = Database["public"]["Tables"]["lessons"]["Row"];

// El temario sale de las tablas course_sections y lessons; courses.data guarda solo
// datos de presentación (tagline, profesor, entregables...). COURSES aporta valores por defecto.
function shape(row: CourseRow, sections: SectionRow[], lessons: LessonRow[]): Course {
  const base = COURSES.find((c) => c.slug === row.slug);
  const saved = (row.data ?? {}) as unknown as Partial<Course>;
  const modules: Module[] = sections
    .filter((s) => s.course_id === row.id)
    .sort((a, b) => a.position - b.position)
    .map((s) => ({
      id: s.id,
      title: s.title,
      lessons: lessons
        .filter((l) => l.course_id === row.id && l.section_id === s.id)
        .sort((a, b) => a.position - b.position)
        .map((l) => ({
          id: l.id,
          title: l.title,
          type: l.type as LessonType,
          duration: l.duration,
        })),
    }));
  return {
    deliverables: [],
    teacher: "Laura Martínez",
    tagline: "",
    description: "",
    ...base,
    ...saved,
    modules,
    id: row.id,
    title: row.title,
    slug: row.slug,
    category: row.category as Course["category"],
    price: Number(row.price),
    status: row.status as Course["status"],
    cover: saved.cover ?? base?.cover ?? courseCover(row.id),
    updatedAt: row.updated_at,
  };
}

// Lee cursos, secciones y lecciones con los permisos (RLS) de quien llama.
async function loadCatalog(db: Db) {
  const [courses, sections, lessons] = await Promise.all([
    db.from("courses").select("*").order("id"),
    db.from("course_sections").select("*"),
    db.from("lessons").select("*"),
  ]);
  if (courses.error || sections.error || lessons.error) return null;
  return courses.data.map((row) => shape(row, sections.data, lessons.data));
}

export const listCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Catálogo no disponible");
  const db = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  const catalog = await loadCatalog(db);
  if (!catalog) throw new Error("Catálogo no disponible");
  return catalog;
});

export const listOwnedCatalog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const catalog = await loadCatalog(context.supabase);
    if (!catalog) throw new Error("No se pudo cargar el catálogo");
    // RLS solo devuelve el texto privado de los cursos a los que se tiene acceso.
    const { data: contents, error } = await context.supabase
      .from("lesson_materials")
      .select("course_id, lesson_id, body");
    if (error) throw new Error("No se pudo cargar el contenido");
    return catalog.map((c) => ({
      ...c,
      modules: c.modules.map((m) => ({
        ...m,
        lessons: m.lessons.map((l) => ({
          ...l,
          body: contents.find((x) => x.course_id === c.id && x.lesson_id === l.id)?.body ?? "",
        })),
      })),
    }));
  });

const lessonSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().trim().min(1).max(200),
  duration: z.string().max(40),
  type: z.enum(["video", "texto", "descarga"]),
  body: z.string().max(10000).optional(),
});
const courseSchema = z.object({
  isNew: z.boolean().default(false),
  id: z.string().min(1).max(100),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(250),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(10000),
  price: z.number().min(0).max(100000),
  category: z.enum(["diseno", "branding", "ilustracion", "motion"]),
  status: z.enum(["publicado", "pausado"]),
  modules: z
    .array(
      z.object({
        id: z.string().min(1).max(100),
        title: z.string().trim().min(1).max(200),
        lessons: z.array(lessonSchema).max(300),
      }),
    )
    .max(100),
  teacher: z.string().max(100),
  tagline: z.string().max(500),
  deliverables: z.array(z.string().max(200)).max(100),
});

export const saveCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => courseSchema.parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    if (!(await isAdmin(db, context.userId))) throw new Error("No autorizado");
    const { id, slug, title, category, price, status, modules, isNew, ...details } = data;
    const { data: previous, error: readError } = await db
      .from("courses")
      .select("data")
      .eq("id", id)
      .maybeSingle();
    if (readError) throw new Error("No se pudo comprobar el curso");
    const previousDetails =
      previous?.data && typeof previous.data === "object" && !Array.isArray(previous.data)
        ? previous.data
        : {};
    const row = {
      id,
      slug,
      title,
      category,
      price,
      status,
      data: { ...previousDetails, ...details },
      updated_at: new Date().toISOString(),
    };

    const { error } = isNew
      ? await db.from("courses").insert(row)
      : await db.from("courses").upsert(row);
    if (error) throw new Error("No se pudo guardar el curso");

    // Temario: primero secciones, luego lecciones (pueden cambiar de sección) y por último lo eliminado.
    const sections = modules.map((m, i) => ({
      course_id: id,
      id: m.id,
      title: m.title,
      position: i,
    }));
    const lessons = modules.flatMap((m) =>
      m.lessons.map((l, j) => ({
        course_id: id,
        section_id: m.id,
        id: l.id,
        title: l.title,
        type: l.type,
        duration: l.duration,
        position: j,
      })),
    );
    if (sections.length) {
      const { error: e } = await db.from("course_sections").upsert(sections);
      if (e) throw new Error("No se pudo guardar el temario");
    }
    if (lessons.length) {
      const { error: e } = await db.from("lessons").upsert(lessons);
      if (e) throw new Error("No se pudo guardar el temario");
    }
    const [{ data: oldLessons }, { data: oldSections }] = await Promise.all([
      db.from("lessons").select("id").eq("course_id", id),
      db.from("course_sections").select("id").eq("course_id", id),
    ]);
    const keepLessons = new Set(lessons.map((l) => l.id));
    const keepSections = new Set(sections.map((s) => s.id));
    const dropLessons = (oldLessons ?? []).map((l) => l.id).filter((x) => !keepLessons.has(x));
    const dropSections = (oldSections ?? []).map((s) => s.id).filter((x) => !keepSections.has(x));
    if (dropLessons.length) {
      const { error: e } = await db
        .from("lessons")
        .delete()
        .eq("course_id", id)
        .in("id", dropLessons);
      if (e) throw new Error("No se pudo actualizar el temario");
    }
    if (dropSections.length) {
      const { error: e } = await db
        .from("course_sections")
        .delete()
        .eq("course_id", id)
        .in("id", dropSections);
      if (e) throw new Error("No se pudo actualizar el temario");
    }

    // Texto privado de las lecciones de tipo texto.
    const privateRows = modules.flatMap((m) =>
      m.lessons
        .filter((l) => l.body)
        .map((l) => ({ course_id: id, lesson_id: l.id, body: l.body ?? "" })),
    );
    if (privateRows.length) {
      const { error: e } = await db.from("lesson_materials").upsert(privateRows);
      if (e) throw new Error("No se pudo guardar el texto");
    }
    return { id };
  });
