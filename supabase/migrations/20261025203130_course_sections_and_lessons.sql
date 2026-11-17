CREATE TABLE public.course_sections (
  course_id text NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  id text NOT NULL CHECK (length(id) BETWEEN 1 AND 100),
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  position integer NOT NULL DEFAULT 0,
  PRIMARY KEY (course_id, id)
);
COMMENT ON TABLE public.course_sections IS 'Secciones (módulos) de cada curso, ordenadas por position';

CREATE TABLE public.lessons (
  course_id text NOT NULL,
  section_id text NOT NULL,
  id text NOT NULL CHECK (length(id) BETWEEN 1 AND 100),
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  type text NOT NULL CHECK (type IN ('video','texto','descarga')),
  duration text NOT NULL DEFAULT '' CHECK (length(duration) <= 40),
  position integer NOT NULL DEFAULT 0,
  PRIMARY KEY (course_id, id),
  FOREIGN KEY (course_id, section_id) REFERENCES public.course_sections(course_id, id) ON DELETE CASCADE ON UPDATE CASCADE
);
COMMENT ON TABLE public.lessons IS 'Lecciones de cada sección. El texto privado de la lección está en lesson_content';
CREATE INDEX lessons_section_idx ON public.lessons(course_id, section_id);

INSERT INTO public.course_sections(course_id, id, title, position)
SELECT c.id, m->>'id', m->>'title', (t.ord - 1)::int
FROM public.courses c, jsonb_array_elements(coalesce(c.data->'modules','[]'::jsonb)) WITH ORDINALITY AS t(m, ord);

INSERT INTO public.lessons(course_id, section_id, id, title, type, duration, position)
SELECT c.id, m->>'id', l->>'id', l->>'title', l->>'type', coalesce(l->>'duration',''), (t.ord - 1)::int
FROM public.courses c,
     jsonb_array_elements(coalesce(c.data->'modules','[]'::jsonb)) AS m,
     jsonb_array_elements(coalesce(m->'lessons','[]'::jsonb)) WITH ORDINALITY AS t(l, ord);

UPDATE public.courses SET data = data - 'modules';

GRANT SELECT ON public.course_sections, public.lessons TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.course_sections, public.lessons TO authenticated;
GRANT ALL ON public.course_sections, public.lessons TO service_role;
ALTER TABLE public.course_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

CREATE POLICY sections_read ON public.course_sections FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_sections.course_id));
CREATE POLICY sections_admin_insert ON public.course_sections FOR INSERT TO authenticated WITH CHECK (public.has_role((select auth.uid()),'admin'));
CREATE POLICY sections_admin_update ON public.course_sections FOR UPDATE TO authenticated USING (public.has_role((select auth.uid()),'admin')) WITH CHECK (public.has_role((select auth.uid()),'admin'));
CREATE POLICY sections_admin_delete ON public.course_sections FOR DELETE TO authenticated USING (public.has_role((select auth.uid()),'admin'));

CREATE POLICY lessons_read ON public.lessons FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.courses c WHERE c.id = lessons.course_id));
CREATE POLICY lessons_admin_insert ON public.lessons FOR INSERT TO authenticated WITH CHECK (public.has_role((select auth.uid()),'admin'));
CREATE POLICY lessons_admin_update ON public.lessons FOR UPDATE TO authenticated USING (public.has_role((select auth.uid()),'admin')) WITH CHECK (public.has_role((select auth.uid()),'admin'));
CREATE POLICY lessons_admin_delete ON public.lessons FOR DELETE TO authenticated USING (public.has_role((select auth.uid()),'admin'));

DROP TRIGGER IF EXISTS validate_progress ON public.lesson_progress;
DROP TRIGGER IF EXISTS validate_notes ON public.lesson_notes;
DROP FUNCTION IF EXISTS public.validate_academy_lesson();

ALTER TABLE public.lesson_progress ADD CONSTRAINT lesson_progress_lesson_fkey FOREIGN KEY (course_id, lesson_id) REFERENCES public.lessons(course_id, id) ON DELETE CASCADE;
ALTER TABLE public.lesson_notes ADD CONSTRAINT lesson_notes_lesson_fkey FOREIGN KEY (course_id, lesson_id) REFERENCES public.lessons(course_id, id) ON DELETE CASCADE;
ALTER TABLE public.lesson_content ADD CONSTRAINT lesson_content_lesson_fkey FOREIGN KEY (course_id, lesson_id) REFERENCES public.lessons(course_id, id) ON DELETE CASCADE;
ALTER TABLE public.lesson_assets ADD CONSTRAINT lesson_assets_lesson_fkey FOREIGN KEY (course_id, lesson_id) REFERENCES public.lessons(course_id, id) ON DELETE CASCADE;

DROP INDEX IF EXISTS public.lesson_progress_course_id_idx;
DROP INDEX IF EXISTS public.lesson_notes_course_id_idx;
DROP INDEX IF EXISTS public.lesson_assets_course_id_idx;
CREATE INDEX lesson_progress_lesson_idx ON public.lesson_progress(course_id, lesson_id);
CREATE INDEX lesson_notes_lesson_idx ON public.lesson_notes(course_id, lesson_id);
CREATE INDEX lesson_assets_lesson_idx ON public.lesson_assets(course_id, lesson_id);