import { Link } from '@tanstack/react-router';
import useEmblaCarousel from 'embla-carousel-react';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Course } from '@/lib/data';

export function HeroCarousel({ courses }: { courses: Course[] }) {
  const [ref, carousel] = useEmblaCarousel({ align: 'center', loop: true });
  const [selected, setSelected] = useState(0);
  useEffect(() => {
    if (!carousel) return;
    const update = () => setSelected(carousel.selectedScrollSnap());
    update();
    carousel.on('select', update).on('reInit', update);
    return () => { carousel.off('select', update).off('reInit', update); };
  }, [carousel]);
  return <section className="hero-carousel" aria-label="Cursos destacados">
    <div ref={ref} className="hero-carousel-viewport">
      <div className="hero-strip">{courses.filter(c => c.status === 'publicado').slice(0, 6).map((c, i) =>
        <div className={`hero-slide ${selected === i ? 'is-selected' : ''}`} key={c.id}><Link to="/cursos/$slug" params={{ slug: c.slug }} tabIndex={selected === i ? 0 : -1}>
          <img src={c.cover} alt={c.title} width={768} height={1024} />
          <span>{c.title}<ArrowRight className="size-4 shrink-0" /></span>
        </Link></div>)}</div>
    </div>
    <div className="container-app flex justify-center gap-2 pb-5">
      <Button variant="outline" size="icon" className="rounded-full" aria-label="Cursos anteriores" title="Cursos anteriores" onClick={() => carousel?.scrollPrev()}><ArrowLeft /></Button>
      <Button variant="outline" size="icon" className="rounded-full" aria-label="Cursos siguientes" title="Cursos siguientes" onClick={() => carousel?.scrollNext()}><ArrowRight /></Button>
    </div>
  </section>;
}