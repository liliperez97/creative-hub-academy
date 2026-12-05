// Compra de un curso, compartida por la página del curso y la ficha del catálogo.
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAccount, canAccess } from "@/lib/academy";
import { useAuth } from "@/lib/auth";
import { startCheckout } from "@/lib/checkout.functions";

export const buyLabel = (owned: boolean, buying: boolean) =>
  owned ? "Ir al curso" : buying ? "Abriendo el pago…" : "Comprar ahora";

/**
 * Botón de compra: sin sesión, lleva al login y vuelve al curso; si ya tiene el curso, lo abre;
 * si no, crea la sesión de pago en el servidor y abre Stripe Checkout.
 */
export function usePurchase(course: { id: string; slug: string }) {
  const auth = useAuth();
  const account = useAccount();
  const navigate = useNavigate();
  const [buying, setBuying] = useState(false);
  const owned = !!account.data?.enrollments.some((e) => e.course_id === course.id && canAccess(e));
  const openCourse = () => navigate({ to: "/mi-cuenta/$slug", params: { slug: course.slug } });

  async function buy() {
    if (owned) return openCourse();
    if (!auth.account)
      return navigate({ to: "/login", search: { redirect: `/cursos/${course.slug}` } });
    setBuying(true);
    try {
      const result = await startCheckout({ data: { courseId: course.id } });
      if (result.owned) return openCourse();
      window.location.assign(result.url);
    } catch (error) {
      setBuying(false);
      toast.error(
        error instanceof Error ? error.message : "No se pudo iniciar el pago. Inténtalo de nuevo.",
      );
    }
  }
  return { buy, buying, owned };
}
