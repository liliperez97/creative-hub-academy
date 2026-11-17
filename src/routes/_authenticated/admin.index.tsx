import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { Plus, Pencil, Pause, Play } from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/demo/status";
import { Button } from "@/components/ui/button";
import { useCatalog, meta } from "@/lib/academy";
import { categoryLabel, eur, lessonCount } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => meta("Administración · Cursos", "Gestiona los cursos de la academia."),
  component: AdminCourses,
});
function AdminCourses() {
  const { data: courses = [], isPending } = useCatalog();
  const qc = useQueryClient();
  const { data: enroll = [] } = useQuery({
    queryKey: ["admin-enroll"],
    queryFn: async () => {
      const { data, error } = await supabase.from("enrollments").select("*");
      if (error) throw error;
      return data;
    },
  });
  return (
    <div>
      <p className="eyebrow text-accent">Administración / Catálogo</p>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h1 className="text-5xl">Cursos.</h1>
        <Button asChild variant="accent" className="rounded-full">
          <Link to="/admin/cursos/$id" params={{ id: "nuevo" }}>
            <Plus />
            Crear curso
          </Link>
        </Button>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        {courses.length} cursos · Una academia en movimiento
      </p>
      <div className="mt-8 divide-y border-y">
        {isPending && <p className="py-10">Cargando catálogo…</p>}
        {courses.map((c) => (
          <div
            key={c.id}
            className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-4 py-5 sm:grid-cols-[64px_minmax(0,1fr)_auto]"
          >
            <img src={c.cover} alt={c.title} className="size-16 rounded-lg object-cover" />
            <div className="min-w-0">
              <h3 className="text-xl">{c.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {categoryLabel(c.category)} · {eur(c.price)} · {lessonCount(c)} lecciones
              </p>
              <p className="eyebrow mt-2 text-muted-foreground">
                {enroll.filter((e) => e.course_id === c.id && !e.revoked).length} inscritos ·{" "}
                {c.updatedAt ? new Date(c.updatedAt).toLocaleDateString("es-ES") : "—"}
              </p>
            </div>
            <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1">
              <StatusBadge status={c.status} />
              <Button asChild variant="outline" size="icon">
                <Link to="/admin/cursos/$id" params={{ id: c.id }} aria-label={`Editar ${c.title}`}>
                  <Pencil />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-9"
                onClick={async () => {
                  const { error } = await supabase
                    .from("courses")
                    .update({
                      status: c.status === "publicado" ? "pausado" : "publicado",
                      updated_at: new Date().toISOString(),
                    })
                    .eq("id", c.id);
                  if (error) toast.error("No se pudo cambiar el estado.");
                  else void qc.invalidateQueries({ queryKey: ["catalog"] });
                }}
              >
                {c.status === "publicado" ? <Pause /> : <Play />}
                {c.status === "publicado" ? "Pausar" : "Publicar"}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
