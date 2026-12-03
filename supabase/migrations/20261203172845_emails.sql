-- Emails con Resend: bienvenida, confirmación de compra y recordatorio de actividad.

-- Bienvenida: la fecha de envío evita mandarla dos veces.
-- Las cuentas que ya existían se marcan como enviadas para no escribir de golpe a todo el alumnado.
ALTER TABLE public.profiles ADD COLUMN welcome_email_sent_at timestamptz;
UPDATE public.profiles SET welcome_email_sent_at = created_at;

-- Actividad: último acceso del alumno al curso y último recordatorio enviado.
ALTER TABLE public.enrollments
  ADD COLUMN last_accessed_at timestamptz,
  ADD COLUMN reminder_sent_at timestamptz;

-- Las compras anteriores a los emails no reciben una confirmación tardía.
UPDATE public.enrollments
SET confirmation_email_sent_at = purchased_at
WHERE payment_status = 'paid' AND confirmation_email_sent_at IS NULL;

-- El alumno no puede escribir en enrollments: esta función solo actualiza su último acceso.
CREATE FUNCTION public.touch_course(p_course_id text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.enrollments
  SET last_accessed_at = now()
  WHERE user_id = auth.uid() AND course_id = p_course_id;
$$;

REVOKE ALL ON FUNCTION public.touch_course(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.touch_course(text) TO authenticated;
