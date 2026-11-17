import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Star, LogOut, Asterisk, UserRound, LayoutDashboard } from "lucide-react";
import { useSession } from "@/lib/session";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/lib/academy";
import { panelForRole } from "@/lib/auth-state";
import { eur, courseHours, type Course } from "@/lib/data";
import { Button } from "@/components/ui/button";
export function Logo() {
  return (
    <Link to="/" aria-label="Academia Creativa, inicio" className="brand">
      <Asterisk
        className="h-9 w-9 rounded-full bg-accent p-1 text-accent-foreground"
        strokeWidth={2}
      />
      <span>
        academia
        <br />
        <b>creativa.</b>
      </span>
    </Link>
  );
}
export function SiteHeader() {
  const session = useSession();
  const auth = useAuth();
  const demoRole = useRouterState({
    select: (s) => s.location.pathname.match(/^\/demo\/(admin|alumno)$/)?.[1],
  });
  const qc = useQueryClient();
  const nav = useNavigate();
  const { data: supportCount = 0 } = useQuery({
    queryKey: ["support-alert"],
    enabled: session?.role === "admin" && !demoRole,
    refetchInterval: 15000,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("support_submissions")
        .select("id", { count: "exact", head: true })
        .eq("status", "open");
      if (error) throw error;
      return count ?? 0;
    },
  });
  async function logout() {
    if (demoRole) {
      await nav({ to: "/login", replace: true });
      return;
    }
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await nav({ to: "/login", replace: true });
  }
  const links =
    auth.loading && !demoRole ? (
      <span role="status" className="text-sm text-muted-foreground">
        Cargando…
      </span>
    ) : demoRole || session ? (
      <>
        {session && !demoRole && (
          <Button asChild size="sm" variant="ghost">
            <Link
              to={panelForRole(session.role)}
              title={
                session.role === "admin" ? "Ir a la administración" : "Ir a mis cursos y mi perfil"
              }
              activeProps={{ "aria-current": "page", className: "bg-secondary" }}
            >
              {session.role === "admin" ? <LayoutDashboard /> : <UserRound />}
              {session.role === "admin" ? "Administración" : "Mi aprendizaje"}
              {session.role === "admin" && supportCount > 0 && (
                <span
                  aria-label={`${supportCount} incidencias pendientes`}
                  title={`${supportCount} incidencias pendientes`}
                  className="grid size-5 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground"
                >
                  {supportCount > 99 ? "99+" : supportCount}
                </span>
              )}
            </Link>
          </Button>
        )}
        <Button size="sm" variant="ghost" aria-label="Salir" title="Salir" onClick={logout}>
          <LogOut />
          Salir
        </Button>
      </>
    ) : (
      <Button asChild variant="outline" className="rounded-full border-foreground px-5">
        <Link to="/login">
          Entrar <ArrowUpRight />
        </Link>
      </Button>
    );
  return (
    <header className="site-header">
      <div className="container-app grid min-h-20 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-3 sm:flex sm:justify-between sm:gap-4">
        <Logo />
        <nav
          aria-label="Tu cuenta"
          className="flex shrink-0 items-center gap-1 max-sm:[&_button]:px-2 max-sm:[&_a]:px-2 max-sm:[&_button]:text-xs max-sm:[&_a]:text-xs sm:gap-2"
        >
          {links}
        </nav>
      </div>
    </header>
  );
}
export function SiteFooter() {
  return (
    <footer className="bg-primary py-14 text-primary-foreground">
      <div className="container-app">
        <div className="grid gap-10 border-b border-primary-foreground/20 pb-10 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-5 max-w-xs text-sm text-primary-foreground/60">
              Un espacio para aprender, experimentar y encontrar tu propia forma de crear.
            </p>
          </div>
          <div>
            <p className="eyebrow mb-4">Explora</p>
            <div className="grid gap-3 text-sm">
              <Link to="/">Cursos online</Link>
              <Link to="/mi-cuenta">Mi aprendizaje</Link>
              <Link to="/login">Acceso alumnos</Link>
            </div>
          </div>
          <div>
            <p className="eyebrow mb-4">Conecta</p>
            <p className="text-sm text-primary-foreground/60">Discord · Instagram · Contacto</p>
            <p className="mt-3 text-xs text-primary-foreground/50">
              Enlaces oficiales próximamente
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-between gap-4 text-xs text-primary-foreground/60">
          <span>© 2026 Academia Creativa · Laura Martínez</span>
          <span>Aviso legal y privacidad · Pendiente de publicación</span>
        </div>
      </div>
    </footer>
  );
}
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="page-enter">{children}</main>
      <SiteFooter />
    </>
  );
}
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            el.classList.add("is-visible");
            o.unobserve(el);
          }
        });
      },
      { threshold: 0.05 },
    );
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  );
}
export function CourseCard({ course }: { course: Course }) {
  return (
    <article className="course-card group">
      <Link to="/cursos/$slug" params={{ slug: course.slug }} className="course-media">
        <img
          src={course.cover}
          alt={course.title}
          loading="lazy"
          width={768}
          height={1024}
          className="course-portrait-image"
        />
      </Link>
      <div className="course-body">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Star className="size-3 fill-accent text-accent" />
          {course.rating ?? 4.8} · {course.modules.length} módulos · {courseHours(course)}
        </span>
        <h3 className="course-body-title">
          <Link to="/cursos/$slug" params={{ slug: course.slug }}>
            {course.title}
          </Link>
        </h3>
        <p className="course-portrait-description text-muted-foreground">{course.tagline}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">Con {course.teacher}</p>
            <p className="mt-0.5 font-semibold">{eur(course.price)}</p>
          </div>
          <Button asChild variant="accent" className="course-pill rounded-full">
            <Link to="/cursos/$slug" params={{ slug: course.slug }}>
              Ver curso <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
export function ProgressBar({ value }: { value: number }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
    >
      <div
        className="progress-fill h-full rounded-full bg-accent"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
export function Gate({ need, children }: { need: "alumno" | "admin"; children: ReactNode }) {
  const { data, isPending, error } = useAccount();
  if (isPending) return <div className="container-app py-24 text-center">Cargando tu espacio…</div>;
  if (!data || (need === "admin" && data.role !== "admin"))
    return (
      <div className="container-app py-24">
        <p className="eyebrow">Tu espacio creativo</p>
        <h1 className="mt-5 text-5xl">
          {data ? "Solo administradores." : "Todo empieza con una idea."}
        </h1>
        <p className="mt-5 text-muted-foreground">
          {error
            ? "No hemos podido cargar tu cuenta."
            : data
              ? "Tu cuenta no tiene permisos de administración."
              : "Inicia sesión para entrar en tus cursos."}
        </p>
        <Button asChild variant="accent" className="mt-6 rounded-full">
          <Link to="/login">
            Iniciar sesión <ArrowUpRight />
          </Link>
        </Button>
      </div>
    );
  return <>{children}</>;
}
