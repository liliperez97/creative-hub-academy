// Catálogo de la portada en cuadrícula. Cada tarjeta lleva a la página del curso; al pulsarla,
// la portada y el título viajan hasta su sitio en esa página (View Transitions del navegador).
import { useRef, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ArrowUpRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { courseHours, eur, type Course } from "@/lib/data";
import { coverEffect } from "@/lib/cover-effects";
import { coverVideo } from "@/lib/cover-videos";
import { ScrollZoom, easeOut } from "./motion-kit";

/** Catálogo en cuadrícula. Las tarjetas entran escalonadas al hacer scroll. */
export function CourseGrid({ courses }: { courses: Course[] }) {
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
          <CourseCard course={c} />
        </motion.div>
      ))}
    </div>
  );
}

function CourseCard({ course }: { course: Course }) {
  const media = useRef<HTMLSpanElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  // La página del curso usa los nombres "course-cover" y "course-title". Solo la tarjeta
  // pulsada los recibe, justo antes de navegar, para que el navegador sepa qué transformar.
  // Con Cmd/Ctrl o rueda se abre otra pestaña: no se marca, para que no queden dos tarjetas
  // con el mismo nombre si después se pulsa otra.
  const markForTransition = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (media.current) media.current.style.viewTransitionName = "course-cover";
    if (title.current) title.current.style.viewTransitionName = "course-title";
  };
  // Vídeo del objeto girando: se reproduce desde el principio al pasar el ratón por la tarjeta.
  const video = coverVideo(course.slug);
  const fx = coverEffect(course.slug);
  const videoRef = useRef<HTMLVideoElement>(null);
  const playVideo = () => {
    const v = videoRef.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.currentTime = 0;
    void v.play().catch(() => {});
  };
  const stopVideo = () => videoRef.current?.pause();
  const link = {
    to: "/cursos/$slug",
    params: { slug: course.slug },
    viewTransition: true,
    onClick: markForTransition,
  } as const;
  return (
    <article
      className={`course-card group${fx?.flash ? " has-flash" : ""}`}
      onPointerEnter={video ? playVideo : undefined}
      onPointerLeave={video ? stopVideo : undefined}
    >
      <Link {...link} className="course-media" aria-label={course.title}>
        <span ref={media} className="course-media-frame">
          {/* Al entrar en pantalla, la portada se aleja hasta su tamaño. */}
          <ScrollZoom className="course-media-zoom">
            <img
              src={course.cover}
              alt=""
              loading="lazy"
              width={768}
              height={1024}
              className="course-portrait-image"
            />
            {fx?.flash && (
              <span
                className="course-fx-flash"
                aria-hidden="true"
                style={{
                  ["--fx-x" as string]: `${fx.flash.x}%`,
                  ["--fx-y" as string]: `${fx.flash.y}%`,
                }}
              />
            )}
            {video && (
              <video
                ref={videoRef}
                src={video}
                className="course-media-video"
                muted
                loop
                playsInline
                preload="none"
                aria-hidden="true"
              />
            )}
          </ScrollZoom>
        </span>
      </Link>
      <div className="course-body">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Star className="size-3 fill-accent text-accent" />
          {course.rating ?? 4.8} · {course.modules.length} módulos · {courseHours(course)}
        </span>
        <h3 ref={title} className="course-body-title">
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
