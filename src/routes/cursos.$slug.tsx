import { createFileRoute, notFound, Link, useNavigate } from "@tanstack/react-router";
import { teacherImage } from "@/lib/teachers";
import { useState, useRef, useEffect } from "react";
import {
  ChevronDown,
  PlayCircle,
  FileText,
  Download,
  Check,
  Star,
  Clock,
  Award,
  Smartphone,
  Globe,
  BarChart,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/site";
import { categoryLabel, eur, lessonCount, courseHours, type LessonType } from "@/lib/data";
import { toast } from "sonner";
import { useCatalog, useAccount, canAccess, meta, catalogOptions } from "@/lib/academy";
import { useAuth } from "@/lib/auth";
import { startCheckout } from "@/lib/checkout.functions";
export const Route = createFileRoute("/cursos/$slug")({
  // ?compra=cancelada: el alumno ha vuelto de Stripe sin pagar.
  validateSearch: (search: Record<string, unknown>): { compra?: "cancelada" } =>
    search["compra"] === "cancelada" ? { compra: "cancelada" } : {},
  loader: async ({ params, context }) => {
    const catalog = await context.queryClient.ensureQueryData(catalogOptions);
    const course = catalog.find((c) => c.slug === params.slug);
    if (!course) throw notFound();
    return { course };
  },
  head: ({ loaderData }) =>
    meta(
      loaderData?.course.title ?? "Curso",
      loaderData?.course.tagline ?? "Descubre un curso creativo.",
    ),
  component: CoursePage,
});
export const lessonIcon = (t: LessonType) =>
  t === "video" ? PlayCircle : t === "texto" ? FileText : Download;
function CoursePage() {
  const { course: base } = Route.useLoaderData();
  const { data: catalog } = useCatalog();
  const course = catalog?.find((c) => c.id === base.id) ?? base;
  const { buy, buying, owned } = usePurchase(course);
  const { compra } = Route.useSearch();
  const [open, setOpen] = useState<string | null>(base.modules[0]?.id ?? null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [summaryVisible, setSummaryVisible] = useState(false);
  useEffect(() => {
    const el = summaryRef.current;
    if (!el) return;
    const o = new IntersectionObserver(
      (entries) => {
        for (const e of entries) setSummaryVisible(e.isIntersecting);
      },
      { threshold: 0.2 },
    );
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const benefits = [
    [Clock, `${courseHours(course)} de contenido`],
    [Award, "Certificado de finalización"],
    [Check, "Acceso de por vida"],
    [BarChart, course.level ?? "Iniciación"],
    [Globe, "Español"],
    [Smartphone, "Móvil y escritorio"],
  ] as const;
  return (
    <PageShell>
      <section className="container-app pt-9 md:pt-12">
        <Link to="/" className="eyebrow text-muted-foreground">
          Catálogo / {categoryLabel(course.category)}
        </Link>
        <div className="mt-6 flex gap-4">
          <span className="eyebrow text-accent">{categoryLabel(course.category)}</span>
          <span className="flex items-center gap-1 text-xs">
            <Star className="size-3 fill-accent text-accent" />
            {course.rating ?? 4.8}
          </span>
        </div>
        <h1 className="mt-3 max-w-4xl text-5xl leading-[1.05] md:text-7xl">{course.title}</h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{course.tagline}</p>
        <p className="eyebrow mt-5">
          Con {course.teacher} / {course.modules.length} módulos / {lessonCount(course)} lecciones
        </p>
      </section>
      <div className="container-app mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-lg">
            <img
              src={course.cover}
              alt={course.title}
              width={1024}
              height={768}
              className="aspect-video w-full object-cover"
            />
            <Button
              disabled
              size="icon"
              variant="secondary"
              className="absolute left-1/2 top-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full"
              aria-label="Tráiler próximamente"
            >
              <PlayCircle />
            </Button>
          </div>
          <section className="mt-12">
            <p className="eyebrow text-accent">01 — El proyecto</p>
            <h2 className="mt-3 text-4xl">Una idea que se convierte en algo tuyo.</h2>
            <p className="mt-5 leading-relaxed text-muted-foreground">{course.description}</p>
            <div className="mt-8 grid gap-7 sm:grid-cols-2">
              <div>
                <h3 className="text-2xl">Qué aprenderás</h3>
                <ul className="mt-4 space-y-3 text-sm">
                  {course.modules.map((m) => (
                    <li key={m.id} className="flex gap-2">
                      <Check className="size-4 shrink-0 text-accent" />
                      {m.title}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-2xl">¿Es para ti?</h3>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  Para personas curiosas que quieren desarrollar su mirada creativa y llevar un
                  proyecto a su portfolio.
                </p>
                <h3 className="mt-5 text-xl">Antes de empezar</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Un ordenador o tablet y las herramientas de la disciplina. No necesitas
                  experiencia profesional.
                </p>
              </div>
            </div>
          </section>
          <section className="mt-12">
            <p className="eyebrow text-accent">02 — Paso a paso</p>
            <h2 className="mt-3 text-4xl">Dentro del curso.</h2>
            <div className="mt-6 divide-y border-y">
              {course.modules.map((m, i) => (
                <div key={m.id}>
                  <Button
                    variant="ghost"
                    aria-expanded={open === m.id}
                    onClick={() => setOpen(open === m.id ? null : m.id)}
                    className="group grid h-auto w-full grid-cols-[minmax(0,1fr)_auto] gap-3 whitespace-normal rounded-none py-5 text-left focus-visible:bg-accent focus-visible:text-accent-foreground"
                  >
                    <span className="min-w-0">
                      <span className="eyebrow mr-3 text-accent group-hover:text-accent-foreground group-focus-visible:text-accent-foreground">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {m.title}
                    </span>
                    <span className="flex items-center gap-3 text-xs text-muted-foreground group-hover:text-accent-foreground group-focus-visible:text-accent-foreground">
                      {m.lessons.length} lecciones
                      <ChevronDown className={`size-4 ${open === m.id ? "rotate-180" : ""}`} />
                    </span>
                  </Button>
                  {open === m.id && (
                    <ul className="space-y-1 pb-5">
                      {m.lessons.map((l) => {
                        const I = lessonIcon(l.type);
                        return (
                          <li
                            key={l.id}
                            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2 text-sm"
                          >
                            <I className="size-4 text-muted-foreground" />
                            <div className="min-w-0">
                              {l.title}
                              <span className="eyebrow block text-muted-foreground">
                                {l.type === "video"
                                  ? "Vídeo"
                                  : l.type === "texto"
                                    ? "Lectura"
                                    : "Descargable"}
                              </span>
                            </div>
                            <span className="text-xs text-muted-foreground">{l.duration}</span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
          <section className="mt-12">
            <p className="eyebrow text-accent">03 — Tu caja de herramientas</p>
            <h2 className="mt-3 text-4xl">Recursos para seguir creando.</h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {course.deliverables.map((d) => (
                <li key={d} className="flex gap-3 border-b py-4 text-sm">
                  <Download className="size-4 shrink-0 text-accent" />
                  {d}
                </li>
              ))}
            </ul>
          </section>
          <section className="mt-12 border-t pt-8">
            <p className="eyebrow text-accent">04 — Sobre el profesor</p>
            <div className="mt-5 flex items-center gap-5">
              {teacherImage(course.teacher) && (
                <img
                  src={teacherImage(course.teacher)}
                  alt={`Ilustración de ${course.teacher}`}
                  loading="lazy"
                  width={768}
                  height={1024}
                  className="size-24 rounded-lg object-cover"
                />
              )}
              <h2 className="text-4xl">{course.teacher}</h2>
            </div>
            <p className="mt-4 text-muted-foreground">
              Profesor especializado en {categoryLabel(course.category).toLowerCase()}. Comparte su
              proceso creativo a través de ejercicios y proyectos prácticos.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {catalog
                ?.filter((c) => c.teacher === course.teacher && c.id !== course.id)
                .map((c) => (
                  <Button
                    key={c.id}
                    asChild
                    variant="outline"
                    className="h-auto whitespace-normal text-left"
                  >
                    <Link to="/cursos/$slug" params={{ slug: c.slug }}>
                      {c.title}
                      <ArrowUpRight />
                    </Link>
                  </Button>
                ))}
            </div>
          </section>
          <section className="my-12">
            <p className="eyebrow text-accent">05 — Antes de dar el paso</p>
            <h2 className="mt-3 text-4xl">Preguntas frecuentes.</h2>
            {[
              [
                "¿Cuándo empieza el curso?",
                "Aprende a tu ritmo. Puedes empezar cuando tengas acceso y volver a las lecciones.",
              ],
              ["¿Incluye certificado?", "Sí. Se desbloquea al completar todas las lecciones."],
              [
                "¿Necesito experiencia previa?",
                "Consulta los requisitos y el nivel del curso. Los proyectos están pensados para aprender practicando.",
              ],
              [
                "¿Cómo se paga?",
                "Con tarjeta, a través de Stripe. Es un pago único y tienes acceso al curso en cuanto se confirma.",
              ],
            ].map(([q, a]) => (
              <details key={q} className="mt-4 border-b py-3">
                <summary className="cursor-pointer text-sm font-semibold">{q}</summary>
                <p className="py-4 text-sm text-muted-foreground">{a}</p>
              </details>
            ))}
          </section>
        </div>
        <aside>
          <div
            ref={summaryRef}
            className="purchase-summary sticky top-6 rounded-lg border bg-card p-7"
          >
            <p className="eyebrow">Una inversión en tus ideas</p>
            <p className="mt-4 font-display text-5xl">{eur(course.price)}</p>
            <p className="mt-2 text-xs">Pago único · Sin suscripciones</p>
            {compra === "cancelada" && !owned && (
              <p role="status" className="mt-5 rounded-md bg-secondary p-3 text-sm">
                Has cancelado el pago. No se ha hecho ningún cargo: puedes intentarlo de nuevo
                cuando quieras.
              </p>
            )}
            <Button
              variant="accent"
              disabled={buying}
              onClick={() => void buy()}
              className="mt-6 h-12 w-full rounded-full"
            >
              {buyLabel(owned, buying)} <ArrowUpRight />
            </Button>
            <ul className="mt-6 space-y-4">
              {benefits.map(([I, t]) => (
                <li key={t} className="flex items-center gap-3 text-sm">
                  <I className="size-4 shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-6 border-t border-foreground/20 pt-4 text-xs">
              Pago seguro con Stripe. Acceso inmediato al curso.
            </p>
          </div>
        </aside>
      </div>
      <div
        className={`sticky bottom-0 z-30 border-t bg-background p-3 transition-all duration-300 lg:hidden ${summaryVisible ? "pointer-events-none translate-y-full opacity-0" : ""}`}
      >
        <div className="container-app grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5">
          <span className="font-display text-2xl">{eur(course.price)}</span>
          <Button
            variant="accent"
            disabled={buying}
            onClick={() => void buy()}
            className="h-12 rounded-full"
          >
            {buyLabel(owned, buying)}
          </Button>
        </div>
      </div>
    </PageShell>
  );
}

const buyLabel = (owned: boolean, buying: boolean) =>
  owned ? "Ir al curso" : buying ? "Abriendo el pago…" : "Comprar ahora";

/**
 * Botón de compra: sin sesión, lleva al login y vuelve al curso; si ya tiene el curso, lo abre;
 * si no, crea la sesión de pago en el servidor y abre Stripe Checkout.
 */
function usePurchase(course: { id: string; slug: string }) {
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
