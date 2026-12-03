import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { meta } from "@/lib/academy";
import { useAuth } from "@/lib/auth";
import { INACTIVITY_DAYS } from "@/lib/emails/inactivity";
import {
  getInactiveStudents,
  previewEmails,
  sendInactivityReminders,
  sendTestEmail,
} from "@/lib/emails.functions";

export const Route = createFileRoute("/_authenticated/admin/emails")({
  head: () => meta("Administración · Emails", "Recordatorios de actividad y plantillas de email."),
  component: Emails,
});

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });

function Emails() {
  return (
    <div>
      <p className="eyebrow text-accent">Administración / Comunicación</p>
      <h1 className="mt-3 text-5xl">Emails.</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        La bienvenida y la confirmación de compra se envían solas. El recordatorio de actividad se
        envía desde aquí.
      </p>
      <Reminders />
      <Templates />
    </div>
  );
}

function Reminders() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["inactive-students"], queryFn: () => getInactiveStudents() });
  const send = useMutation({
    mutationFn: (enrollmentIds: string[]) => sendInactivityReminders({ data: { enrollmentIds } }),
    onSuccess: (result) => {
      if (result.sent.length)
        toast.success(
          result.sent.length === 1
            ? "Recordatorio enviado."
            : `${result.sent.length} recordatorios enviados.`,
        );
      for (const f of result.failed) toast.error(f.error);
      if (result.skipped)
        toast.info("Algunos alumnos ya han vuelto al curso: no se les ha escrito.");
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["inactive-students"] }),
  });
  const rows = list.data ?? [];
  const pending = rows.filter((r) => !r.alreadyReminded);

  return (
    <section className="mt-10 border-t pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="text-3xl">Recordatorio de actividad</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Alumnos con acceso a un curso y más de {INACTIVITY_DAYS} días sin actividad: ni han
            entrado al curso ni han completado una lección desde entonces. No aparecen los cursos
            terminados ni los accesos retirados.
          </p>
        </div>
        <Button
          variant="accent"
          className="rounded-full"
          disabled={!pending.length || send.isPending}
          onClick={() => {
            if (
              window.confirm(
                `¿Enviar el recordatorio a ${pending.length} ${pending.length === 1 ? "alumno" : "alumnos"}?`,
              )
            )
              send.mutate(pending.map((r) => r.enrollmentId));
          }}
        >
          {send.isPending ? <Loader2 className="animate-spin" /> : <Send />}
          Enviar a los pendientes ({pending.length})
        </Button>
      </div>

      {list.isPending ? (
        <p role="status" className="mt-6 text-muted-foreground">
          Buscando alumnos inactivos…
        </p>
      ) : list.isError ? (
        <p role="alert" className="mt-6 text-destructive">
          No se pudo cargar la lista: {list.error.message}
        </p>
      ) : !rows.length ? (
        <p className="mt-6 rounded-md bg-secondary p-6 text-muted-foreground">
          Nadie lleva más de {INACTIVITY_DAYS} días sin actividad. ¡Buena señal!
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-3 pr-4 font-medium">Alumno</th>
                <th className="py-3 pr-4 font-medium">Curso</th>
                <th className="py-3 pr-4 font-medium">Progreso</th>
                <th className="py-3 pr-4 font-medium">Sin actividad</th>
                <th className="py-3 pr-4 font-medium">Recordatorio</th>
                <th className="py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.enrollmentId} className="border-b align-top">
                  <td className="py-3 pr-4">
                    <p className="font-medium">{r.studentName || "Sin nombre"}</p>
                    <p className="text-muted-foreground">{r.email}</p>
                  </td>
                  <td className="py-3 pr-4">{r.courseTitle}</td>
                  <td className="py-3 pr-4">
                    {r.completedLessons} / {r.totalLessons} lecciones
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-medium">{r.daysInactive} días</p>
                    <p className="text-muted-foreground">desde el {date(r.lastActivityAt)}</p>
                  </td>
                  <td className="py-3 pr-4">
                    {r.alreadyReminded && r.reminder_sent_at ? (
                      <span className="status-badge bg-success-soft text-success">
                        Enviado el {date(r.reminder_sent_at)}
                      </span>
                    ) : (
                      <span className="status-badge bg-warning-soft text-warning">Pendiente</span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={send.isPending}
                      onClick={() => send.mutate([r.enrollmentId])}
                    >
                      {r.alreadyReminded ? "Reenviar" : "Enviar"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const KINDS = [
  {
    id: "welcome",
    label: "Bienvenida",
    when: "Al entrar por primera vez con la cuenta confirmada.",
  },
  { id: "purchase", label: "Confirmación de compra", when: "Justo después de pagar un curso." },
  { id: "reminder", label: "Recordatorio", when: "Manual, desde la lista de arriba." },
] as const;
type Kind = (typeof KINDS)[number]["id"];

function Templates() {
  const [kind, setKind] = useState<Kind>("welcome");
  const auth = useAuth();
  const [to, setTo] = useState<string | null>(null);
  const recipient = to ?? auth.account?.user.email ?? "";
  const preview = useQuery({ queryKey: ["email-previews"], queryFn: () => previewEmails() });
  const test = useMutation({
    mutationFn: () => sendTestEmail({ data: { kind, to: recipient } }),
    onSuccess: ({ to }) => toast.success(`Prueba enviada a ${to}.`),
    onError: (error) => toast.error(error.message),
  });
  const email = preview.data?.[kind];
  const info = KINDS.find((k) => k.id === kind)!;

  return (
    <section className="mt-12 border-t pt-8">
      <h2 className="text-3xl">Plantillas</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Así ven los alumnos cada email, con datos de ejemplo. Sin dominio propio, Resend solo
        entrega al email con el que se creó la cuenta de Resend: envía las pruebas a ese email.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <Button
            key={k.id}
            size="sm"
            variant={kind === k.id ? "default" : "outline"}
            onClick={() => setKind(k.id)}
          >
            {k.label}
          </Button>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md bg-secondary p-4 text-sm">
        <div>
          <p>
            <span className="text-muted-foreground">Asunto: </span>
            <b>{email?.subject ?? "…"}</b>
          </p>
          <p className="text-muted-foreground">Cuándo se envía: {info.when}</p>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            test.mutate();
          }}
        >
          <label className="sr-only" htmlFor="test-recipient">
            Enviar la prueba a
          </label>
          <input
            id="test-recipient"
            type="email"
            required
            value={recipient}
            onChange={(event) => setTo(event.target.value)}
            placeholder="tu email de Resend"
            className="field h-9 w-64 bg-background"
          />
          <Button size="sm" variant="outline" disabled={test.isPending || !email}>
            {test.isPending ? <Loader2 className="animate-spin" /> : <Send />}
            Enviar prueba
          </Button>
        </form>
      </div>
      {preview.isError ? (
        <p role="alert" className="mt-4 text-destructive">
          No se pudo cargar la vista previa: {preview.error.message}
        </p>
      ) : (
        <iframe
          title={`Vista previa: ${info.label}`}
          srcDoc={email?.html ?? ""}
          sandbox=""
          className="mt-4 h-[760px] w-full rounded-md border bg-white"
        />
      )}
    </section>
  );
}
