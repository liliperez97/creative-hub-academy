-- Códigos de descuento de Stripe Checkout.
-- discount_code: el código promocional que escribió el alumno al pagar (p. ej. BLACKFRIDAY20).
-- discount_amount: cuánto se descontó, en euros. amount_paid sigue siendo lo que se cobró de verdad.
-- Las compras anteriores se quedan sin código (NULL): se pagaron a precio completo.
ALTER TABLE public.enrollments
  ADD COLUMN discount_code text,
  ADD COLUMN discount_amount numeric(10, 2);
