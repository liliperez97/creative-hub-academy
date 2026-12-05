// Catálogo como galería de láminas colgadas en una pared: un carrusel horizontal que se arrastra,
// y cada curso se abre a pantalla completa con su ficha, sin cambiar de página. La página /cursos/$slug sigue
// existiendo para los enlaces directos, los emails y los buscadores.
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion, useInView } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Clock, Layers, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { categoryLabel, courseHours, eur, lessonCount, type Course } from "@/lib/data";
import { teacherImage } from "@/lib/teachers";
import { buyLabel, usePurchase } from "@/lib/use-purchase";
import { easeOut } from "./motion-kit";

const two = (n: number) => String(n).padStart(2, "0");

export function CoursePanels({
  courses,
  onOpen,
}: {
  courses: Course[];
  onOpen: (slug: string) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const inView = useInView(track, { once: true, margin: "0px 0px -15% 0px" });
  const drag = useRef({ active: false, moved: false, x: 0, left: 0 });
  const [progress, setProgress] = useState(0);
  const [current, setCurrent] = useState(1);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = () => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setProgress(max > 0 ? el.scrollLeft / max : 1);
    setEdges({ start: el.scrollLeft < 4, end: el.scrollLeft > max - 4 });
    const [a, b] = Array.from(el.children) as HTMLElement[];
    const step = a && b ? b.offsetLeft - a.offsetLeft : 1;
    setCurrent(Math.min(courses.length, Math.round(el.scrollLeft / step) + 1));
  };
  useEffect(() => {
    track.current?.scrollTo({ left: 0 });
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courses.length, courses[0]?.id]);

  const scrollByPage = (dir: 1 | -1) =>
    track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.75, behavior: "smooth" });

  // Arrastrar con el ratón (con el dedo o el trackpad ya se desplaza solo).
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || !track.current) return;
    drag.current = { active: true, moved: false, x: e.clientX, left: track.current.scrollLeft };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d.active || !track.current) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      track.current.classList.add("is-dragging");
    }
    if (d.moved) track.current.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    drag.current.active = false;
    track.current?.classList.remove("is-dragging");
  };

  if (!courses.length)
    return (
      <p className="py-16 text-center text-muted-foreground">No hay cursos en esta categoría.</p>
    );

  return (
    <div className="stories">
      <motion.div
        ref={track}
        layoutScroll
        className="stories-track"
        onScroll={measure}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onClickCapture={(e) => {
          // Un arrastre no debe abrir el curso que queda debajo del ratón.
          if (drag.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            drag.current.moved = false;
          }
        }}
        initial="hidden"
        // Con animate (y no whileInView) los paneles que llegan después, al cambiar de
        // categoría o al cargar el catálogo, también entran animados.
        animate={inView ? "shown" : "hidden"}
        transition={{ staggerChildren: 0.07 }}
      >
        {courses.map((c) => {
          const avatar = teacherImage(c.teacher);
          return (
            <motion.button
              key={c.id}
              type="button"
              className="story-card"
              onClick={() => onOpen(c.slug)}
              aria-label={`${c.title}, con ${c.teacher}. Ver la ficha del curso`}
              variants={{
                hidden: { opacity: 0, y: 50, rotate: -1.5 },
                shown: { opacity: 1, y: 0, rotate: 0 },
              }}
              transition={{ duration: 1, ease: easeOut }}
            >
              <span className="story-head">
                <span className="story-title">{c.title}</span>
                <span className="story-teacher">{c.teacher}</span>
              </span>
              <motion.div
                layoutId={`course-media-${c.slug}`}
                className="story-media"
                style={{ borderRadius: 0 }}
              >
                <img
                  src={c.cover}
                  alt=""
                  draggable={false}
                  loading="lazy"
                  width={768}
                  height={1024}
                />
              </motion.div>
              {avatar && (
                <img
                  src={avatar}
                  alt=""
                  draggable={false}
                  loading="lazy"
                  width={768}
                  height={1024}
                  className="story-avatar"
                />
              )}
              <span className="story-price">{eur(c.price)}</span>
            </motion.button>
          );
        })}
      </motion.div>
      <div className="stories-bar">
        <div className="flex items-center gap-4">
          <span className="stories-mark" aria-hidden="true" />
          <div>
            <p className="font-display text-2xl leading-none">Cursos</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Diseño, Branding, Ilustración, Motion
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-mono text-xs text-muted-foreground">
            {two(current)} / {two(courses.length)}
          </span>
          <span className="stories-progress" aria-hidden="true">
            <span style={{ transform: `scaleX(${Math.max(0.06, progress)})` }} />
          </span>
          <span className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              className="rounded-full bg-transparent"
              aria-label="Cursos anteriores"
              disabled={edges.start}
              onClick={() => scrollByPage(-1)}
            >
              <ArrowLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="rounded-full bg-transparent"
              aria-label="Más cursos"
              disabled={edges.end}
              onClick={() => scrollByPage(1)}
            >
              <ArrowRight />
            </Button>
          </span>
        </div>
      </div>
    </div>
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
