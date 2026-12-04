import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { Button } from "@/components/ui/button";
import { meta, useCatalog } from "@/lib/academy";
import { COURSES, eur, lessonCount } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated/admin/ventas")({
  head: () => meta("Administración · Métricas", "Ventas, cursos y evolución del aprendizaje."),
  component: Sales,
});
function Sales() {
  const [range, setRange] = useState(30);
  const [mode, setMode] = useState("live");
  const { data: courses = COURSES } = useCatalog();
  const { data: live } = useQuery({
    queryKey: ["admin-metrics"],
    queryFn: async () => {
      const [e, p, l] = await Promise.all([
        supabase.from("enrollments").select("*"),
        supabase.from("profiles").select("*"),
        supabase.from("lesson_progress").select("*"),
      ]);
      for (const x of [e, p, l]) if (x.error) throw x.error;
      return { enroll: e.data ?? [], profiles: p.data ?? [], progress: l.data ?? [] };
    },
  });
  const cutoff = Date.now() - range * 86400000;
  // Lo cobrado de verdad: con un código de descuento es menos que el precio del curso. Las
  // compras sin importe guardado (anteriores a Stripe) cuentan a precio completo.
  const paidAmount = (e: { course_id: string; amount_paid: number | null }) =>
    e.amount_paid ?? courses.find((c) => c.id === e.course_id)?.price ?? 0;
  const paidInRange =
    live?.enroll.filter(
      (e) => e.payment_status === "paid" && new Date(e.purchased_at).getTime() >= cutoff,
    ) ?? [];
  const rows = courses
    .map((c, i) => {
      if (mode === "sample") {
        const units = Math.round((150 - i * 9) * (range / 30));
        return { name: c.title.slice(0, 22), full: c.title, units, total: units * c.price };
      }
      const sales = paidInRange.filter((e) => e.course_id === c.id);
      const total = sales.reduce((n, e) => n + paidAmount(e), 0);
      return { name: c.title.slice(0, 22), full: c.title, units: sales.length, total };
    })
    .sort((a, b) => b.units - a.units);
  const revenue = rows.reduce((n, r) => n + r.total, 0);
  const tx = rows.reduce((n, r) => n + r.units, 0);
  const newStudents =
    mode === "sample"
      ? Math.round((92 * range) / 30)
      : (live?.profiles.filter((p) => new Date(p.created_at).getTime() >= cutoff).length ?? 0);
  const completion =
    mode === "sample"
      ? 68
      : Math.round(
          ((live?.enroll.reduce((n, e) => {
            const c = courses.find((c) => c.id === e.course_id);
            return (
              n +
              (c
                ? (live?.progress.filter((p) => p.user_id === e.user_id && p.course_id === c.id)
                    .length ?? 0) / Math.max(1, lessonCount(c))
                : 0)
            );
          }, 0) ?? 0) /
            Math.max(1, live?.enroll.length ?? 0)) *
            100,
        );
  const timeline = Array.from({ length: Math.min(range, 30) }, (_, i) => {
    const date = new Date(
      Date.now() - (Math.min(range, 30) - 1 - i) * (range / Math.min(range, 30)) * 86400000,
    );
    return {
      date: date.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit" }),
      revenue:
        mode === "sample"
          ? Math.round((revenue / 30) * (0.55 + ((i * 7) % 13) / 12))
          : (live?.enroll
              .filter(
                (e) =>
                  e.payment_status === "paid" &&
                  new Date(e.purchased_at).toDateString() === date.toDateString(),
              )
              .reduce((n, e) => n + paidAmount(e), 0) ?? 0),
    };
  });
  const codes = [
    ...paidInRange
      .filter((e) => e.discount_code)
      .reduce((map, e) => {
        const row = map.get(e.discount_code!) ?? {
          code: e.discount_code!,
          uses: 0,
          discount: 0,
          revenue: 0,
        };
        row.uses++;
        row.discount += e.discount_amount ?? 0;
        row.revenue += paidAmount(e);
        return map.set(row.code, row);
      }, new Map<string, { code: string; uses: number; discount: number; revenue: number }>())
      .values(),
  ].sort((a, b) => b.uses - a.uses);
  return (
    <div>
      <p className="eyebrow text-accent">Administración / El pulso de la academia</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
        <h1 className="text-5xl">Métricas & ventas.</h1>
        <div className="flex gap-1">
          {[7, 30, 90].map((r) => (
            <Button
              key={r}
              size="sm"
              variant={range === r ? "default" : "outline"}
              onClick={() => setRange(r)}
            >
              {r} días
            </Button>
          ))}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <label className="text-xs">
          Datos{" "}
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="field ml-2 w-auto pr-11"
          >
            <option value="sample">Muestra ficticia</option>
            <option value="live">Datos reales</option>
          </select>
        </label>
      </div>
      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Ingresos del periodo", eur(revenue)],
          ["Transacciones", tx.toLocaleString("es-ES")],
          ["Nuevos alumnos", String(newStudents)],
          ["Ticket medio", eur(tx ? revenue / tx : 0)],
        ].map(([l, v], i) => (
          <div key={l} className={`rounded-lg p-5 ${i === 0 ? "bg-mustard" : "border"}`}>
            <p className="eyebrow">{l}</p>
            <p className="mt-3 font-display text-4xl">{v}</p>
          </div>
        ))}
      </div>
      <section className="mt-10 border-t pt-7">
        <h2 className="text-3xl">Ideas que crecen.</h2>
        <p className="eyebrow mt-2 text-muted-foreground">Evolución de ventas / Euros</p>
        <div className="mt-6 h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeline}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                minTickGap={30}
              />
              <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} width={45} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="revenue"
                name="Ingresos"
                stroke="var(--accent)"
                strokeWidth={3}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="mt-10 border-t pt-7">
        <h2 className="text-3xl">Ingresos por curso.</h2>
        <div className="mt-6 h-72 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows.slice(0, 6)}>
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: "var(--muted-foreground)" }} />
              <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} width={45} />
              <Tooltip />
              <Bar dataKey="total" name="Ingresos" fill="var(--mustard)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      {mode === "live" && (
        <section className="mt-10 border-t pt-7">
          <h2 className="text-3xl">Códigos de descuento.</h2>
          <p className="eyebrow mt-2 text-muted-foreground">
            Compras con código en los últimos {range} días
          </p>
          {codes.length === 0 ? (
            <p className="mt-5 max-w-2xl text-sm text-muted-foreground">
              Aún no se ha usado ningún código en este periodo. Los códigos se crean en el panel de
              Stripe, en Catálogo de productos → Cupones, y los alumnos los escriben al pagar.
            </p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="eyebrow border-b text-muted-foreground">
                    <th className="py-3 font-normal">Código</th>
                    <th className="py-3 text-right font-normal">Usos</th>
                    <th className="py-3 text-right font-normal">Descontado</th>
                    <th className="py-3 text-right font-normal">Cobrado</th>
                  </tr>
                </thead>
                <tbody>
                  {codes.map((c) => (
                    <tr key={c.code} className="border-b">
                      <td className="py-3 font-mono">{c.code}</td>
                      <td className="py-3 text-right">{c.uses}</td>
                      <td className="py-3 text-right">−{eur(c.discount)}</td>
                      <td className="py-3 text-right">{eur(c.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="border-t pt-7">
          <h2 className="text-3xl">Los más elegidos.</h2>
          {rows.slice(0, 5).map((r, i) => (
            <div
              key={r.full}
              className="mt-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-b pb-4"
            >
              <span className="font-display text-3xl text-accent">0{i + 1}</span>
              <p className="text-sm">{r.full}</p>
              <p className="text-xs">{r.units} ventas</p>
            </div>
          ))}
        </section>
        <section className="bg-primary p-6 text-primary-foreground">
          <p className="eyebrow">Aprendizaje / Finalización media</p>
          <p className="mt-8 font-display text-7xl">{completion}%</p>
          <p className="mt-5 text-sm text-primary-foreground/60">
            Porcentaje medio de lecciones completadas por matrícula.
          </p>
        </section>
      </div>
    </div>
  );
}
