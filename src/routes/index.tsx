import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { MotionConfig, motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight, ArrowDown, Asterisk, Star, Quote } from "lucide-react";
import { PageShell } from "@/components/site";
import { CourseGrid, CourseSheetPresence } from "@/components/course-catalog";
import {
  CountUp,
  FadeUp,
  Lines,
  Parallax,
  ScrollMarquee,
  ScrollWords,
  easeOut,
} from "@/components/motion-kit";
import { Button } from "@/components/ui/button";
import { CATEGORIES, COURSES, TESTIMONIALS, type Category } from "@/lib/data";
import { useCatalog, meta, catalogOptions } from "@/lib/academy";
import { TEACHERS, teacherImage } from "@/lib/teachers";
import lucia from "@/assets/student-lucia.jpg";
import javier from "@/assets/student-javier.jpg";
import carmen from "@/assets/student-carmen.jpg";
export const Route = createFileRoute("/")({
  // ?curso=<slug>: la ficha de ese curso abierta a pantalla completa (se puede compartir).
  validateSearch: (search: Record<string, unknown>): { curso?: string } =>
    typeof search["curso"] === "string" && search["curso"] ? { curso: search["curso"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogOptions),
  head: () =>
    meta(
      "Academia Creativa · Aprende a crear",
      "Cursos de diseño, branding, ilustración y motion. Un espacio creativo de Laura Martínez.",
    ),
  component: Home,
});
function Home() {
  const [cat, setCat] = useState<Category | "all">("all");
  const [sort, setSort] = useState("popular");
  const { data: courses = COURSES } = useCatalog();
  const { curso } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  // Si la ficha se abrió desde aquí, «Volver» deshace ese paso del historial (y el botón
  // Atrás del navegador también la cierra). Si se llegó con el enlace, solo se quita ?curso.
  const openedHere = useRef(false);
  const openCourse = useCallback(
    (slug: string) => {
      openedHere.current = true;
      void navigate({ search: { curso: slug }, resetScroll: false });
    },
    [navigate],
  );
  const closeCourse = useCallback(() => {
    if (openedHere.current) {
      openedHere.current = false;
      window.history.back();
    } else void navigate({ search: {}, resetScroll: false, replace: true });
  }, [navigate]);
  const openCourseData = courses.find((c) => c.slug === curso && c.status === "publicado");
  const hero = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: hero,
    offset: ["start start", "end start"],
  });
  const heroY = useTransform(heroProgress, [0, 1], [0, 120]);
  const cta = useRef<HTMLElement>(null);
  const { scrollYProgress: ctaProgress } = useScroll({
    target: cta,
    offset: ["start end", "end end"],
  });
  const wordY = useTransform(ctaProgress, [0, 1], ["55%", "8%"]);
  const heroOpacity = useTransform(heroProgress, [0, 0.9], [1, 0]);
  const list = courses
    .filter((c) => c.status === "publicado" && (cat === "all" || cat === c.category))
    .sort((a, b) =>
      sort === "price"
        ? a.price - b.price
        : sort === "new"
          ? (Date.parse(b.updatedAt ?? "") || 0) - (Date.parse(a.updatedAt ?? "") || 0)
          : (b.students ?? 0) - (a.students ?? 0),
    );
  return (
    <MotionConfig reducedMotion="user">
      <PageShell>
        <section ref={hero} className="hero-stage pb-8 pt-5 md:pb-10 md:pt-7">
          <motion.div className="container-app" style={{ y: heroY, opacity: heroOpacity }}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 text-[10px] font-semibold uppercase">
              <p className="text-muted-foreground">Una academia de Laura Martínez</p>
              <p className="text-right">
                Diseño · Branding
                <br />
                Ilustración · Motion
              </p>
            </div>
            <Lines
              as="h1"
              onMount
              className="hero-mega mt-4 pb-2 text-center md:mt-5"
              lines={[
                <>
                  <span className="hero-academia">Academia</span>{" "}
                  {/* Píldora con una portada, entre las palabras del titular. */}
                  <motion.span
                    className="hero-pill"
                    aria-hidden="true"
                    initial={{ clipPath: "inset(0 50% 0 50% round 999px)" }}
                    animate={{ clipPath: "inset(0 0% 0 0% round 999px)" }}
                    transition={{ duration: 1, ease: easeOut, delay: 0.6 }}
                  >
                    <img src={pillCover} alt="" width={768} height={1024} />
                  </motion.span>{" "}
                  <span className="hero-creative">
                    creativa<span className="hero-period">.</span>
                  </span>
                </>,
              ]}
            />
            <motion.p
              className="mx-auto mt-3 max-w-lg text-center text-sm leading-relaxed text-muted-foreground"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease: easeOut, delay: 0.45 }}
            >
              Menos mirar. Más crear. Aprende con quienes viven del diseño y dale forma a lo que
              tienes en mente.
            </motion.p>
            <motion.div
              className="mt-4 flex justify-center"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: easeOut, delay: 0.65 }}
            >
              <Button asChild variant="accent" className="h-10 rounded-full px-5 font-semibold">
                <a href="#catalogo">
                  Explorar cursos <ArrowUpRight />
                </a>
              </Button>
            </motion.div>
          </motion.div>
        </section>
        <div className="border-y bg-background">
          <div className="container-app grid grid-cols-3 gap-4 py-7">
            <div>
              <CountUp
                to={2500}
                format={formatStudents}
                className="text-3xl font-extrabold tabular-nums"
              />
              <p className="eyebrow mt-1 text-muted-foreground">Alumnos creativos</p>
            </div>
            <div className="border-l pl-5">
              <CountUp
                to={12}
                format={formatInt}
                className="text-3xl font-extrabold tabular-nums"
              />
              <p className="eyebrow mt-1 text-muted-foreground">Cursos / 4 disciplinas</p>
            </div>
            <div className="border-l pl-5">
              <CountUp
                to={4.8}
                format={formatRating}
                className="whitespace-nowrap text-3xl font-extrabold tabular-nums"
              />
              <p className="eyebrow mt-1 text-muted-foreground">Valoración media</p>
            </div>
          </div>
        </div>
        <section className="container-app py-20 md:py-28">
          <FadeUp y={12}>
            <p className="eyebrow text-muted-foreground">Nuestra forma de aprender</p>
          </FadeUp>
          <ScrollWords
            className="manifesto mt-6"
            tokens={[
              "Aquí no vienes a ver vídeos.",
              { image: manifestoCovers[0] },
              "Vienes a terminar algo tuyo que puedas enseñar: una marca,",
              { image: manifestoCovers[1] },
              "un personaje, un logo que se mueve.",
            ]}
          />
        </section>
        <section id="catalogo" className="scroll-mt-8 py-16 md:py-20">
          <div className="container-app">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <FadeUp y={12}>
                  <p className="eyebrow text-muted-foreground">
                    01 — Encuentra tu próximo proyecto
                  </p>
                </FadeUp>
                <Lines
                  className="section-title mt-3"
                  lines={["Tu curiosidad.", <em key="em">Tu siguiente curso.</em>]}
                />
              </div>
              <FadeUp delay={0.2} className="max-w-xs text-sm text-muted-foreground">
                De una idea en una libreta a una pieza de portfolio. Empieza donde estás.
              </FadeUp>
            </div>
            <div className="mt-9 flex flex-col justify-between gap-4 border-y py-4 lg:flex-row">
              <div role="tablist" aria-label="Categorías" className="flex flex-wrap gap-1">
                {CATEGORIES.map((c) => (
                  <Button
                    key={c.id}
                    role="tab"
                    aria-selected={cat === c.id}
                    variant={cat === c.id ? "default" : "ghost"}
                    className="rounded-full px-4 text-xs"
                    onClick={() => setCat(c.id)}
                  >
                    {c.label}
                  </Button>
                ))}
              </div>
              <label className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                Ordenar
                <select
                  className="border-none bg-transparent py-2 font-semibold text-foreground"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="popular">Más popular</option>
                  <option value="new">Más nuevo</option>
                  <option value="price">Precio: menor a mayor</option>
                </select>
              </label>
            </div>
          </div>
          <div className="container-app mt-9">
            <CourseGrid courses={list} onOpen={openCourse} />
          </div>
        </section>
        <ScrollMarquee variant="pill" text="Diseño · Branding · Ilustración · Motion ·" />
        <section className="bg-mustard py-16 md:py-24">
          <div className="container-app steps-layout">
            <div className="steps-intro">
              <FadeUp y={12}>
                <p className="eyebrow">02 — A tu manera</p>
              </FadeUp>
              <Lines
                className="section-title mt-4"
                lines={["El proceso es tuyo.", "El primer paso, también."]}
              />
              <motion.span
                className="mt-8 hidden md:inline-block"
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              >
                <ArrowDown className="size-14" />
              </motion.span>
            </div>
            <div className="steps-list">
              {STEPS.map(([n, t, d], i) => (
                <FadeUp key={n} delay={0.05} y={60}>
                  {/* En ordenador las tarjetas se quedan fijas y se apilan una sobre otra. */}
                  <article className="step-card" style={{ ["--i" as string]: i }}>
                    <span className="font-display text-7xl leading-none">{n}</span>
                    <div>
                      <h3 className="text-3xl">{t}</h3>
                      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
                        {d}
                      </p>
                    </div>
                  </article>
                </FadeUp>
              ))}
            </div>
          </div>
        </section>
        <section className="container-app py-16 md:py-20">
          <div>
            <FadeUp y={12}>
              <p className="eyebrow text-muted-foreground">03 — De creativo a creativo</p>
            </FadeUp>
            <div className="mt-5 grid items-center gap-12 md:grid-cols-2">
              <Parallax offset={50} rotate={3} className="polaroid mx-auto w-[75%]">
                <img
                  src={teacherImage("Laura Martínez")}
                  alt="Ilustración de Laura Martínez"
                  loading="lazy"
                  width={768}
                  height={1024}
                  className="aspect-[4/4.4] w-full object-cover"
                />
                <p className="eyebrow mt-4">Estudio creativo</p>
              </Parallax>
              <div>
                <Lines
                  className="section-title"
                  lines={["Aprende de quienes", <em key="em">no dejan de crear.</em>]}
                />
                <FadeUp delay={0.15} className="mt-6 text-sm leading-relaxed text-muted-foreground">
                  Una academia impulsada por Laura Martínez, donde la práctica y la mirada personal
                  van primero. Nuestros cursos reúnen cuatro especialidades para descubrir tu
                  camino.
                </FadeUp>
                <div className="mt-7 divide-y">
                  {TEACHERS.filter((t) => t.name !== "Laura Martínez").map((t, i) => (
                    <FadeUp
                      key={t.name}
                      y={16}
                      delay={0.2 + i * 0.08}
                      className="flex items-center gap-3 py-3"
                    >
                      <img
                        src={t.image}
                        alt={`Ilustración de ${t.name}`}
                        loading="lazy"
                        width={768}
                        height={1024}
                        className="size-12 rounded-full object-cover"
                      />
                      <div className="min-w-0">
                        <span className="font-display text-xl">{t.name}</span>
                        <p className="eyebrow text-muted-foreground">{t.specialty}</p>
                      </div>
                    </FadeUp>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="bg-primary py-16 text-primary-foreground [&_.text-muted-foreground]:text-primary-foreground/60">
          <div className="container-app">
            <FadeUp y={12}>
              <p className="eyebrow text-muted-foreground">
                04 — Ideas que se convierten en proyectos
              </p>
            </FadeUp>
            <Lines className="section-title mt-4" lines={["Lo dicen quienes crean."]} />
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {TESTIMONIALS.map((t, i) => (
                <FadeUp key={t.name} delay={i * 0.15}>
                  <figure className="border-t border-primary-foreground/25 pt-6">
                    <div className="flex gap-1 text-foreground">
                      {Array.from({ length: 5 }, (_, j) => (
                        <Star key={j} className="size-3 fill-foreground" />
                      ))}
                    </div>
                    <Quote className="mt-6 size-6 text-foreground" />
                    <blockquote className="mt-3 font-display text-2xl leading-snug">
                      {t.text}
                    </blockquote>
                    <figcaption className="mt-6 flex items-center gap-3 text-sm">
                      <img
                        src={[lucia, javier, carmen][i]}
                        alt={`Retrato de ${t.name}`}
                        loading="lazy"
                        width={816}
                        height={816}
                        className="size-12 rounded-full object-cover"
                      />
                      <div>
                        <b>{t.name}</b>
                        <p className="eyebrow mt-1 text-muted-foreground">{COURSES[i]?.title}</p>
                      </div>
                    </figcaption>
                  </figure>
                </FadeUp>
              ))}
            </div>
          </div>
        </section>
        <section ref={cta} className="cta-stage">
          <div className="container-app relative z-[1] flex flex-col items-center text-center">
            <FadeUp y={20}>
              <span className="cta-icon" aria-hidden="true">
                <Asterisk className="size-7" />
              </span>
            </FadeUp>
            <p className="eyebrow mt-7">Tu próxima idea empieza aquí</p>
            <Lines
              className="section-title mt-4"
              lines={["¿Lista para", <em key="em">dar el salto?</em>]}
            />
            <FadeUp delay={0.25} y={20} className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild variant="accent" className="h-12 rounded-full px-6 font-semibold">
                <a href="#catalogo">
                  Encuentra tu curso <ArrowUpRight />
                </a>
              </Button>
              <Button asChild variant="outline" className="h-12 rounded-full px-6">
                <Link to="/login">Crear mi cuenta</Link>
              </Button>
            </FadeUp>
          </div>
          {/* La palabra gigante sube desde detrás del pie de página. */}
          <motion.p className="cta-wordmark" style={{ y: wordY }} aria-hidden="true">
            creativa<span>.</span>
          </motion.p>
        </section>
      </PageShell>
      <CourseSheetPresence course={openCourseData} onClose={closeCourse} />
    </MotionConfig>
  );
}

// En español, toLocaleString no separa los miles de los números de 4 cifras (2500).
const formatStudents = (n: number) => {
  const v = Math.round(n);
  return `+${v >= 1000 ? `${Math.floor(v / 1000)}.${String(v % 1000).padStart(3, "0")}` : v}`;
};
const formatInt = (n: number) => String(Math.round(n));
const formatRating = (n: number) =>
  `${n.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ★`;

// Portadas que se cuelan entre las palabras del titular y del manifiesto.
const coverOf = (slug: string) => COURSES.find((c) => c.slug === slug)?.cover ?? COURSES[0]!.cover;
const pillCover = coverOf("ilustracion-digital-en-procreate");
const manifestoCovers = [
  coverOf("identidad-de-marca-desde-cero"),
  coverOf("logo-animado"),
] as const;

const STEPS = [
  ["01", "Encuentra tu chispa", "Elige la disciplina y el proyecto que despiertan tu curiosidad."],
  [
    "02",
    "Hazlo a tu ritmo",
    "Lecciones, ejercicios y recursos. Vuelve a ellos cuando lo necesites.",
  ],
  ["03", "Crea algo tuyo", "Completa tu proyecto y consigue tu certificado de finalización."],
] as const;
