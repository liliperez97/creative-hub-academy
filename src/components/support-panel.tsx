import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, Check, Send, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getSupport, replySupport, setSupportStatus } from "@/lib/support.functions";

export function SupportPanel({
  admin = false,
  userId,
  names = {},
}: {
  admin?: boolean;
  userId?: string;
  names?: Record<string, string>;
}) {
  const load = useServerFn(getSupport);
  const reply = useServerFn(replySupport);
  const update = useServerFn(setSupportStatus);
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState("open");
  const [busy, setBusy] = useState(false);
  const query = useQuery({ queryKey: ["support"], queryFn: () => load(), refetchInterval: 15000 });
  const tickets = query.data?.tickets.filter((t) => !userId || t.user_id === userId) ?? [];
  const ticket = tickets.find((t) => t.id === selected);
  async function refresh() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["support"] }),
      qc.invalidateQueries({ queryKey: ["support-alert"] }),
      qc.invalidateQueries({ queryKey: ["admin-students"] }),
    ]);
  }
  if (query.isPending) return <p className="py-6 text-sm">Cargando incidencias…</p>;
  if (query.error)
    return (
      <div className="py-6">
        <p className="text-destructive">No se pudieron cargar las incidencias.</p>
        <Button variant="outline" onClick={() => query.refetch()}>
          Reintentar
        </Button>
      </div>
    );
  if (ticket)
    return (
      <section className="min-w-0">
        <Button variant="link" className="px-0" onClick={() => setSelected(null)}>
          <ArrowLeft />
          Volver a incidencias
        </Button>
        <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground break-words">
              {names[ticket.user_id]} · {new Date(ticket.created_at).toLocaleString("es-ES")}
            </p>
            <h3 className="mt-3 text-3xl break-words">{ticket.subject}</h3>
            <span
              className={`mt-3 inline-block rounded-md px-3 py-1 text-xs font-semibold ${ticket.status === "resolved" ? "bg-secondary text-secondary-foreground" : "bg-accent text-accent-foreground"}`}
            >
              {ticket.status === "resolved" ? "Resuelta" : "Pendiente"}
            </span>
          </div>
          {admin && (
            <Button
              variant={ticket.status === "resolved" ? "outline" : "accent"}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await update({
                    data: {
                      id: ticket.id,
                      status: ticket.status === "resolved" ? "open" : "resolved",
                    },
                  });
                  await refresh();
                  toast.success(
                    ticket.status === "resolved" ? "Incidencia reabierta" : "Incidencia resuelta",
                  );
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "No se pudo guardar.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {ticket.status === "resolved" ? <RotateCcw /> : <Check />}
              {ticket.status === "resolved" ? "Reabrir" : "Marcar como resuelta"}
            </Button>
          )}
        </div>
        <p className="mt-6 border-b pb-6 whitespace-pre-wrap break-words text-sm leading-relaxed">
          {ticket.message}
        </p>
        <div className="divide-y">
          {query.data?.replies
            .filter((r) => r.submission_id === ticket.id)
            .map((r) => (
              <article key={r.id} className="py-5">
                <p className="text-xs font-semibold">
                  {r.user_id === ticket.user_id ? "Alumno" : "Equipo de soporte"}{" "}
                  <span className="font-normal text-muted-foreground">
                    · {new Date(r.created_at).toLocaleString("es-ES")}
                  </span>
                </p>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {r.message}
                </p>
              </article>
            ))}
        </div>
        {ticket.resolved_at && (
          <p className="mt-5 text-xs text-muted-foreground">
            Resuelta el {new Date(ticket.resolved_at).toLocaleString("es-ES")}
          </p>
        )}
        {(admin || ticket.status === "open") && (
          <form
            className="mt-6 grid gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const message = String(new FormData(form).get("message"));
              setBusy(true);
              try {
                await reply({ data: { id: ticket.id, message } });
                form.reset();
                await refresh();
                toast.success("Respuesta enviada");
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "No se pudo enviar.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="grid gap-2 text-sm">
              Respuesta
              <textarea name="message" className="field min-h-28" required maxLength={5000} />
            </label>
            <Button variant="accent" className="w-fit" disabled={busy}>
              <Send />
              {busy ? "Guardando…" : "Enviar respuesta"}
            </Button>
          </form>
        )}
      </section>
    );
  return (
    <section className="min-w-0">
      <div role="tablist" aria-label="Estado de incidencias" className="my-5 flex gap-2">
        {[
          ["open", "Pendientes"],
          ["resolved", "Resueltas"],
        ].map(([id, label]) => (
          <Button
            key={id}
            role="tab"
            aria-selected={filter === id}
            variant={filter === id ? "default" : "ghost"}
            onClick={() => setFilter(id ?? "open")}
          >
            {label} ({tickets.filter((t) => t.status === id).length})
          </Button>
        ))}
      </div>
      {tickets.filter((t) => t.status === filter).length === 0 && (
        <p className="py-6 text-sm text-muted-foreground">
          No hay incidencias {filter === "open" ? "pendientes" : "resueltas"}.
        </p>
      )}
      {tickets
        .filter((t) => t.status === filter)
        .map((t) => (
          <article
            key={t.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b py-5"
          >
            <div className="min-w-0">
              <p className="break-words text-xs text-muted-foreground">
                {names[t.user_id]} · {new Date(t.created_at).toLocaleDateString("es-ES")}
              </p>
              <h3 className="mt-2 break-words text-xl">{t.subject}</h3>
              <p className="mt-2 line-clamp-2 break-words text-sm text-muted-foreground">
                {t.message}
              </p>
            </div>
            <Button
              variant="outline"
              size="icon"
              aria-label={`Ver incidencia: ${t.subject}`}
              title="Ver detalle"
              onClick={() => setSelected(t.id)}
            >
              <ArrowUpRight />
            </Button>
          </article>
        ))}
    </section>
  );
}
