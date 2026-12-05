// Animaciones de la portada con la librería motion. Respetan «reducir movimiento» del sistema
// gracias al <MotionConfig reducedMotion="user"> de la portada.
import { useEffect, useRef, type ReactNode } from "react";
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";

export const easeOut = [0.22, 1, 0.36, 1] as const;

/** Aparece subiendo cuando entra en pantalla (una sola vez). */
export function FadeUp({
  children,
  className,
  delay = 0,
  y = 36,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.9, ease: easeOut, delay }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Título que entra línea a línea, cada una saliendo de detrás de una máscara.
 * `onMount`: se anima al cargar la página en vez de al hacer scroll (para el Hero).
 */
export function Lines({
  lines,
  className,
  as = "h2",
  delay = 0,
  onMount = false,
}: {
  lines: ReactNode[];
  className?: string;
  as?: "h1" | "h2" | "p";
  delay?: number;
  onMount?: boolean;
}) {
  const Tag = motion[as];
  const trigger = onMount ? { animate: "shown" } : { whileInView: "shown" };
  return (
    <Tag
      className={className}
      initial="hidden"
      {...trigger}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ staggerChildren: 0.12, delayChildren: delay }}
    >
      {lines.map((line, i) => (
        <span key={i} className="line-mask">
          <motion.span
            className="line-inner"
            variants={{ hidden: { y: "110%" }, shown: { y: "0%" } }}
            transition={{ duration: 1, ease: easeOut }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/** Número que cuenta desde 0 al entrar en pantalla. */
export function CountUp({
  to,
  format,
  className,
}: {
  to: number;
  format: (n: number) => string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduce) {
      el.textContent = format(to);
      return;
    }
    const controls = animate(0, to, {
      duration: 1.8,
      ease: easeOut,
      onUpdate: (n) => (el.textContent = format(n)),
    });
    return () => controls.stop();
  }, [inView, reduce, to, format]);
  return (
    <span ref={ref} className={className}>
      {format(to)}
    </span>
  );
}

/** Se desplaza más despacio (o más deprisa) que la página: sensación de profundidad. */
export function Parallax({
  children,
  className,
  offset = 60,
  rotate = 0,
}: {
  children: ReactNode;
  className?: string;
  offset?: number;
  rotate?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  const r = useTransform(scrollYProgress, [0, 1], [-rotate, rotate]);
  return (
    <motion.div ref={ref} className={className} style={{ y, rotate: r }}>
      {children}
    </motion.div>
  );
}

/** Una palabra (o una imagen en píldora) dentro de un texto que se colorea con el scroll. */
export type ScrollToken = string | { image: string };

/**
 * Texto grande que pasa de gris a tinta palabra a palabra mientras se hace scroll por él.
 * Las imágenes van en píldoras, en línea con las palabras.
 */
export function ScrollWords({ tokens, className }: { tokens: ScrollToken[]; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 50%"] });
  const units = tokens.flatMap<ScrollToken>((t) =>
    typeof t === "string" ? t.split(" ").filter(Boolean) : [t],
  );
  return (
    <p ref={ref} className={className}>
      {units.map((u, i) => (
        <ScrollWord
          key={i}
          progress={scrollYProgress}
          from={i / units.length}
          to={(i + 1) / units.length}
        >
          {typeof u === "string" ? (
            u
          ) : (
            <span className="scroll-pill">
              <img src={u.image} alt="" loading="lazy" width={768} height={1024} />
            </span>
          )}
        </ScrollWord>
      ))}
    </p>
  );
}

function ScrollWord({
  progress,
  from,
  to,
  children,
}: {
  progress: MotionValue<number>;
  from: number;
  to: number;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const opacity = useTransform(progress, [from, to], [0.16, 1]);
  return (
    <>
      <motion.span style={{ opacity: reduce ? 1 : opacity }}>{children}</motion.span>{" "}
    </>
  );
}

/** Franja de texto grande que se desliza en horizontal al hacer scroll. */
export function ScrollMarquee({
  text,
  className,
  variant = "outline",
}: {
  text: string;
  className?: string;
  /** outline: con bordes arriba y abajo, alternando relleno y contorno. pill: sin bordes, en relleno y cursiva. */
  variant?: "outline" | "pill";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(
    scrollYProgress,
    [0, 1],
    variant === "pill" ? ["10%", "-45%"] : ["0%", "-35%"],
  );
  return (
    <div
      ref={ref}
      className={`${variant === "pill" ? "pill-marquee" : "scroll-marquee"} ${className ?? ""}`}
      aria-hidden="true"
    >
      <motion.div style={{ x }} className="scroll-marquee-row">
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i}>{text}</span>
        ))}
      </motion.div>
    </div>
  );
}
