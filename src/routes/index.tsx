import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, ArrowDown, Star, Quote } from "lucide-react";
import { PageShell, CourseCard, Reveal } from "@/components/site";
import { Button } from "@/components/ui/button";
import { CATEGORIES, COURSES, TESTIMONIALS, type Category } from "@/lib/data";
import { useCatalog, meta, catalogOptions } from "@/lib/academy";
import { TEACHERS, teacherImage } from "@/lib/teachers";
import lucia from "@/assets/student-lucia.jpg";
import javier from "@/assets/student-javier.jpg";
import carmen from "@/assets/student-carmen.jpg";
export const Route = createFileRoute("/")({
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
    <PageShell>
      <section className="hero-stage pb-8 pt-5 md:pb-10 md:pt-7">
        <div className="container-app">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 text-[10px] font-semibold uppercase">
            <p className="text-muted-foreground">Una academia de Laura Martínez</p>
            <p className="text-right">
              Diseño · Branding
              <br />
              Ilustración · Motion
            </p>
          </div>
          <h1 className="hero-mega mt-4 pb-2 text-center md:mt-5">
            <span className="hero-academia">Academia</span>{" "}
            <span className="hero-creative">
              creativa<span className="hero-period">.</span>
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-center text-sm leading-relaxed text-muted-foreground">
            Menos mirar. Más crear. Aprende con quienes viven del diseño y dale forma a lo que
            tienes en mente.
          </p>
          <div className="mt-4 flex justify-center">
            <Button asChild variant="accent" className="h-10 rounded-full px-5 font-semibold">
              <a href="#catalogo">
                Explorar cursos <ArrowUpRight />
              </a>
            </Button>
          </div>
        </div>
      </section>
      <div className="border-y bg-background">
        <div className="container-app grid grid-cols-3 gap-4 py-7">
          <div>
            <span className="text-3xl font-extrabold">+2.500</span>
            <p className="eyebrow mt-1 text-muted-foreground">Alumnos creativos</p>
          </div>
          <div className="border-l pl-5">
            <span className="text-3xl font-extrabold">12</span>
            <p className="eyebrow mt-1 text-muted-foreground">Cursos / 4 disciplinas</p>
          </div>
          <div className="border-l pl-5">
            <span className="text-3xl font-extrabold">4,8 ★</span>
            <p className="eyebrow mt-1 text-muted-foreground">Valoración media</p>
          </div>
        </div>
      </div>
      <section id="catalogo" className="container-app scroll-mt-8 py-16 md:py-20">
        <Reveal>
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="eyebrow text-muted-foreground">01 — Encuentra tu próximo proyecto</p>
              <h2 className="section-title mt-3">
                Tu curiosidad.
                <br />
                <em>Tu siguiente curso.</em>
              </h2>
            </div>
            <p className="max-w-xs text-sm text-muted-foreground">
              De una idea en una libreta a una pieza de portfolio. Empieza donde estás.
            </p>
          </div>
        </Reveal>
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
        <div className="mx-auto mt-9 grid max-w-[1120px] gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-14">
          {list.map((c) => (
            <Reveal key={c.id}>
              <CourseCard course={c} />
            </Reveal>
          ))}
        </div>
      </section>
      <section className="bg-mustard py-16 md:py-20">
        <div className="container-app">
          <Reveal>
            <p className="eyebrow">02 — A tu manera</p>
            <div className="mt-4 flex items-start justify-between gap-5">
              <h2 className="section-title">
                El proceso es tuyo.
                <br />
                El primer paso, también.
              </h2>
              <ArrowDown className="hidden size-14 md:block" />
            </div>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {[
                [
                  "01",
                  "Encuentra tu chispa",
                  "Elige la disciplina y el proyecto que despiertan tu curiosidad.",
                ],
                [
                  "02",
                  "Hazlo a tu ritmo",
                  "Lecciones, ejercicios y recursos. Vuelve a ellos cuando lo necesites.",
                ],
                [
                  "03",
                  "Crea algo tuyo",
                  "Completa tu proyecto y consigue tu certificado de finalización.",
                ],
              ].map(([n, t, d]) => (
                <div key={n} className="border-t border-foreground/30 pt-5">
                  <span className="font-display text-6xl">{n}</span>
                  <h3 className="mt-5 text-3xl">{t}</h3>
                  <p className="mt-3 max-w-xs text-sm leading-relaxed">{d}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
      <section className="container-app py-16 md:py-20">
        <Reveal>
          <p className="eyebrow text-muted-foreground">03 — De creativo a creativo</p>
          <div className="mt-5 grid items-center gap-12 md:grid-cols-2">
            <div className="polaroid mx-auto w-[75%]">
              <img
                src={teacherImage("Laura Martínez")}
                alt="Ilustración de Laura Martínez"
                loading="lazy"
                width={768}
                height={1024}
                className="aspect-[4/4.4] w-full object-cover"
              />
              <p className="eyebrow mt-4">Estudio creativo</p>
            </div>
            <div>
              <h2 className="section-title">
                Aprende de quienes
                <br />
                <em>no dejan de crear.</em>
              </h2>
              <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
                Una academia impulsada por Laura Martínez, donde la práctica y la mirada personal
                van primero. Nuestros cursos reúnen cuatro especialidades para descubrir tu camino.
              </p>
              <div className="mt-7 divide-y">
                {TEACHERS.filter((t) => t.name !== "Laura Martínez").map((t) => (
                  <div key={t.name} className="flex items-center gap-3 py-3">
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
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-muted-foreground"></p>
            </div>
          </div>
        </Reveal>
      </section>
      <section className="bg-primary py-16 text-primary-foreground [&_.text-muted-foreground]:text-primary-foreground/60">
        <div className="container-app">
          <p className="eyebrow text-muted-foreground">04 — Ideas que se convierten en proyectos</p>
          <h2 className="section-title mt-4">Lo dicen quienes crean.</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {TESTIMONIALS.map((t, i) => (
              <Reveal key={t.name}>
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
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="bg-accent py-16 text-accent-foreground md:py-20">
        <div className="container-app flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <p className="eyebrow">Tu próxima idea empieza aquí</p>
            <h2 className="section-title mt-4">
              ¿Lista para
              <br />
              <em>dar el salto?</em>
            </h2>
          </div>
          <Button asChild variant="default" className="h-14 rounded-full px-8">
            <a href="#catalogo">
              Encuentra tu curso <ArrowUpRight />
            </a>
          </Button>
        </div>
      </section>
    </PageShell>
  );
}
