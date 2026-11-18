-- Pagos con Stripe.
-- stripe_session_id: sesión de Stripe Checkout que pagó el curso. Es única, así que
--   procesar el mismo pago dos veces (webhook repetido o página de éxito) no crea dos compras.
-- amount_paid: importe cobrado, en euros.
-- confirmation_email_sent_at: cuándo se envió el email de confirmación, para enviarlo una sola vez.
-- La restricción UNIQUE(user_id, course_id) ya existe desde academy_core.
ALTER TABLE public.enrollments
  ADD COLUMN stripe_session_id text,
  ADD COLUMN amount_paid numeric(10, 2),
  ADD COLUMN confirmation_email_sent_at timestamptz;

ALTER TABLE public.enrollments
  ADD CONSTRAINT enrollments_stripe_session_id_key UNIQUE (stripe_session_id);
