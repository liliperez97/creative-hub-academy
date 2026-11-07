import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell } from "@/components/site";
import { COURSES } from "@/lib/data";
import { meta } from "@/lib/academy";
import { DemoAdmin } from "@/components/demo/admin";
import { DemoStudent } from "@/components/demo/student";

export const Route = createFileRoute("/demo/$role")({
  loader: ({ params }) => {
    if (params.role !== "admin" && params.role !== "alumno") throw notFound();
    return { role: params.role };
  },
  head: ({ loaderData }) =>
    meta(
      loaderData?.role === "admin" ? "Administración · Vista previa" : "Alumno · Vista previa",
      "Vista previa del espacio de Academia Creativa.",
    ),
  component: Demo,
});
function Demo() {
  const { role } = Route.useLoaderData();
  const [courses, setCourses] = useState(() => structuredClone(COURSES));
  const admin = role === "admin";
  return (
    <PageShell>
      <div className="container-app py-12">
        <p className="eyebrow text-accent">
          {admin ? "Administración" : "Mi aprendizaje"}
        </p>
        <h1 className="mt-5 text-5xl md:text-6xl">
          {admin ? "Tu academia." : "Sigue tu curiosidad."}
        </h1>
        {admin ? (
          <DemoAdmin courses={courses} setCourses={setCourses} />
        ) : (
          <DemoStudent courses={courses} />
        )}
      </div>
    </PageShell>
  );
}
