import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canReplyToSupport } from "./support-rules";
import { isAdmin } from "./roles";

export const sendSupport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z
      .object({
        subject: z.string().trim().min(1).max(200),
        message: z.string().trim().min(1).max(5000),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("support_submissions")
      .insert({ user_id: context.userId, ...data });
    if (error)
      throw new Error("No se pudo enviar la incidencia. Máximo cinco solicitudes por hora.");
    return { ok: true };
  });

export const getSupport = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [tickets, replies] = await Promise.all([
      context.supabase
        .from("support_submissions")
        .select("*")
        .order("created_at", { ascending: false }),
      context.supabase.from("support_replies").select("*").order("created_at"),
    ]);
    if (tickets.error || replies.error) throw new Error("No se pudieron cargar las incidencias.");
    return { tickets: tickets.data, replies: replies.data, userId: context.userId };
  });

export const replySupport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z.object({ id: z.string().uuid(), message: z.string().trim().min(1).max(5000) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const [admin, ticket] = await Promise.all([
      isAdmin(context.supabase, context.userId),
      context.supabase
        .from("support_submissions")
        .select("user_id,status")
        .eq("id", data.id)
        .single(),
    ]);
    if (
      ticket.error ||
      !ticket.data ||
      !canReplyToSupport(ticket.data.status, ticket.data.user_id, context.userId, admin)
    )
      throw new Error("No puedes responder esta incidencia.");
    const { error } = await context.supabase
      .from("support_replies")
      .insert({ submission_id: data.id, user_id: context.userId, message: data.message });
    if (error) throw new Error("No se pudo enviar la respuesta.");
    return { ok: true };
  });

export const setSupportStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z.object({ id: z.string().uuid(), status: z.enum(["open", "resolved"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context.supabase, context.userId)))
      throw new Error("Solo administración puede resolver incidencias.");
    const result = await context.supabase
      .from("support_submissions")
      .update({ status: data.status })
      .eq("id", data.id)
      .select("id")
      .single();
    if (result.error) throw new Error("No se pudo actualizar la incidencia.");
    return { ok: true };
  });
