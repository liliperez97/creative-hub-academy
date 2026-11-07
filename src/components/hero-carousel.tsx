import { Link } from '@tanstack/react-router';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Course } from '@/lib/data';

export function HeroCarousel({ courses }: { courses: Course[] }) {
  const [ref, carousel] = useEmblaCarousel({ align: 'center', loop: true });
  return <section className="hero-carousel" aria-label="Cursos destacados">
    <div ref={ref} className="hero-carousel-viewport">
      <div className="hero-strip">{courses.filter(c => c.status === 'publicado').slice(0, 6).map(c =>
        <div className="hero-slide" key={c.id}><Link to="/cursos/$slug" params={{ slug: c.slug }}>
          <img src={c.cover} alt={c.title} width={768} height={1024} />
          <span>{c.title}<ArrowRight className="size-4 shrink-0" /></span>
        </Link></div>)}</div>
    </div>
    <div className="container-app flex justify-end gap-2 pb-5">
      <Button variant="outline" size="icon" className="rounded-full" aria-label="Cursos anteriores" title="Cursos anteriores" onClick={() => carousel?.scrollPrev()}><ArrowLeft /></Button>
      <Button variant="outline" size="icon" className="rounded-full" aria-label="Cursos siguientes" title="Cursos siguientes" onClick={() => carousel?.scrollNext()}><ArrowRight /></Button>
    </div>
  </section>;
}