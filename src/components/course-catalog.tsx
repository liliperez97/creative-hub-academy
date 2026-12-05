// Catálogo en cuadrícula. Al pulsar un curso, su portada crece hasta la pantalla completa con la
// ficha, sin cambiar de página. La página /cursos/$slug sigue
// existiendo para los enlaces directos, los emails y los buscadores.
import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowUpRight, Check, Clock, Layers, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { categoryLabel, courseHours, eur, lessonCount, type Course } from "@/lib/data";
import { teacherImage } from "@/lib/teachers";
import { buyLabel, usePurchase } from "@/lib/use-purchase";
import { easeOut } from "./motion-kit";

const two = (n: number) => String(n).padStart(2, "0");

/** Un clic normal abre la ficha; con Cmd/Ctrl, rueda o clic derecho el enlace funciona como siempre. */
const plainClick = (e: MouseEvent) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** Catálogo en cuadrícula. Las tarjetas entran escalonadas al hacer scroll. */
export function CourseGrid({
  courses,
  onOpen,
}: {
  courses: Course[];
  onOpen: (slug: string) => void;
}) {
  if (!courses.length)
    return (
      <p className="py-16 text-center text-muted-foreground">No hay cursos en esta categoría.</p>
    );
  return (
    <div className="course-grid">
      {courses.map((c, i) => (
        <motion.div
          key={c.id}
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "0px 0px -8% 0px" }}
          // En cada fila de tres, cada tarjeta llega un poco después que la anterior.
          transition={{ duration: 0.9, ease: easeOut, delay: (i % 3) * 0.12 }}
        >
          <CourseCard course={c} onOpen={onOpen} />
        </motion.div>
      ))}
    </div>
  );
}

/**
 * Movimiento de la portada de una tarjeta:
 * - al hacer scroll, la imagen se desplaza dentro del marco (parallax);
 * - con el ratón encima, la tarjeta se inclina hacia el cursor y un brillo lo sigue.
 * Sin ratón (pantallas táctiles) solo hay parallax, y con «reducir movimiento», nada.
 */
function useMediaMotion() {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-9%", "9%"]);

  const spring = { stiffness: 180, damping: 18, mass: 0.6 };
  const rotateX = useSpring(0, spring);
  const rotateY = useSpring(0, spring);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const glareOpacity = useSpring(0, spring);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgb(255 255 255 / ${glareOpacity}) 0%, transparent 55%)`;

  const onPointerMove = (e: PointerEvent) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    rotateY.set((px - 0.5) * 10);
    rotateX.set((0.5 - py) * 8);
    gx.set(px * 100);
    gy.set(py * 100);
    glareOpacity.set(0.45);
  };
  const reset = () => {
    rotateX.set(0);
    rotateY.set(0);
    glareOpacity.set(0);
  };
  return {
    ref,
    onPointerMove,
    reset,
    glare,
    tilt: reduce ? {} : { rotateX, rotateY, transformPerspective: 900 },
    parallax: reduce ? {} : { y },
  };
}

function CourseCard({ course, onOpen }: { course: Course; onOpen: (slug: string) => void }) {
  const open = (e: MouseEvent) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    onOpen(course.slug);
  };
  const link = { to: "/cursos/$slug", params: { slug: course.slug }, onClick: open } as const;
  const media = useMediaMotion();
  return (
    <article className="course-card group">
      <motion.div
        className="course-media-tilt"
        style={media.tilt}
        onPointerMove={media.onPointerMove}
        onPointerLeave={media.reset}
        onClickCapture={media.reset}
      >
        <Link {...link} ref={media.ref} className="course-media" aria-label={course.title}>
          <motion.div
            layoutId={`course-media-${course.slug}`}
            className="course-media-morph"
            style={{ borderRadius: 18 }}
          >
            {/* Más alta que el marco: se desplaza más despacio que la página (parallax). */}
            <motion.div className="course-media-parallax" style={media.parallax}>
              <img
                src={course.cover}
                alt=""
                loading="lazy"
                width={768}
                height={1024}
                className="course-portrait-image"
              />
            </motion.div>
            <motion.span
              className="course-media-glare"
              style={{ background: media.glare }}
              aria-hidden="true"
            />
          </motion.div>
        </Link>
      </motion.div>
      <div className="course-body">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Star className="size-3 fill-accent text-accent" />
          {course.rating ?? 4.8} · {course.modules.length} módulos · {courseHours(course)}
        </span>
        <h3 className="course-body-title">
          <Link {...link}>{course.title}</Link>
        </h3>
        <p className="course-portrait-description text-muted-foreground">{course.tagline}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">Con {course.teacher}</p>
            <p className="mt-0.5 font-semibold">{eur(course.price)}</p>
          </div>
          <Button asChild variant="accent" className="course-pill rounded-full">
            <Link {...link}>
              Ver curso <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

/** La ficha a pantalla completa. Va dentro de <AnimatePresence> para animar la salida. */
export function CourseSheet({ course, onClose }: { course: Course; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const { buy, buying, owned } = usePurchase(course);
  const teacher = teacherImage(course.teacher);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      previous?.focus({ preventScroll: true });
    };
  }, [onClose]);

  const titleId = `course-sheet-${course.slug}`;
  return (
    <div className="course-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <motion.div
        className="course-sheet-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
      />
      <div className="course-sheet-scroll">
        <motion.div
          layoutId={`course-media-${course.slug}`}
          className="course-sheet-media"
          // Mismo nombre que la portada de /cursos/$slug: al ir al temario completo, el navegador
          // transforma una imagen en la otra (View Transitions).
          style={{ borderRadius: 0, viewTransitionName: "course-cover" }}
          transition={{ duration: 0.75, ease: easeOut }}
        >
          <img src={course.cover} alt="" width={768} height={1024} />
          <motion.div
            className="course-sheet-heading"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20, transition: { duration: 0.2 } }}
            transition={{ duration: 0.8, ease: easeOut, delay: 0.35 }}
          >
            <p className="eyebrow">{categoryLabel(course.category)}</p>
            <h2
              id={titleId}
              className="course-sheet-title"
              style={{ viewTransitionName: "course-title" }}
            >
              {course.title}
            </h2>
            <p className="course-sheet-tagline">{course.tagline}</p>
          </motion.div>
        </motion.div>

        <motion.aside
          className="course-sheet-info"
          initial={{ opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 60, transition: { duration: 0.25 } }}
          transition={{ duration: 0.7, ease: easeOut, delay: 0.25 }}
        >
          <div className="flex items-center gap-3">
            {teacher && (
              <img
                src={teacher}
                alt=""
                width={768}
                height={1024}
                className="size-12 rounded-full object-cover"
              />
            )}
            <div className="min-w-0">
              <p className="eyebrow text-muted-foreground">Imparte</p>
              <p className="font-display text-xl">{course.teacher}</p>
            </div>
          </div>

          <dl className="course-sheet-facts">
            <div>
              <dt>
                <Star className="size-3.5" /> Valoración
              </dt>
              <dd>{(course.rating ?? 4.8).toLocaleString("es-ES")}</dd>
            </div>
            <div>
              <dt>
                <Layers className="size-3.5" /> Lecciones
              </dt>
              <dd>{lessonCount(course)}</dd>
            </div>
            <div>
              <dt>
                <Clock className="size-3.5" /> Duración
              </dt>
              <dd>{courseHours(course)}</dd>
            </div>
          </dl>

          <p className="text-sm leading-relaxed text-muted-foreground">{course.description}</p>

          {course.deliverables.length > 0 && (
            <div>
              <p className="eyebrow">Lo que vas a crear</p>
              <ul className="mt-3 space-y-2 text-sm">
                {course.deliverables.slice(0, 4).map((d) => (
                  <li key={d} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent-foreground" /> {d}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="eyebrow">Temario</p>
            <ol className="course-sheet-modules">
              {course.modules.map((m, i) => (
                <li key={m.id}>
                  <span className="font-mono text-xs text-muted-foreground">{two(i + 1)}</span>
                  <span>{m.title}</span>
                  <span className="text-xs text-muted-foreground">{m.lessons.length} lecc.</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="course-sheet-buy">
            <div>
              <p className="eyebrow text-muted-foreground">Acceso para siempre</p>
              <p className="font-display text-4xl">{eur(course.price)}</p>
            </div>
            <Button
              variant="accent"
              className="h-12 rounded-full px-6 font-semibold"
              disabled={buying}
              onClick={buy}
            >
              {buyLabel(owned, buying)} <ArrowUpRight />
            </Button>
          </div>
          <Link
            to="/cursos/$slug"
            params={{ slug: course.slug }}
            viewTransition
            className="text-sm font-semibold underline underline-offset-4"
          >
            Ver el temario completo
          </Link>
        </motion.aside>
      </div>
      <motion.button
        ref={closeRef}
        type="button"
        className="course-sheet-close"
        onClick={onClose}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <X className="size-4" /> Volver
      </motion.button>
    </div>
  );
}

export function CourseSheetPresence({
  course,
  onClose,
}: {
  course: Course | undefined;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {course && <CourseSheet key={course.slug} course={course} onClose={onClose} />}
    </AnimatePresence>
  );
}
