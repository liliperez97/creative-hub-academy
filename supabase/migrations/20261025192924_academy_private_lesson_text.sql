CREATE TABLE public.lesson_content(course_id text NOT NULL REFERENCES public.courses(id),lesson_id text NOT NULL,body text NOT NULL CHECK(length(body)<=10000),PRIMARY KEY(course_id,lesson_id));
GRANT SELECT,INSERT,UPDATE,DELETE ON public.lesson_content TO authenticated;GRANT ALL ON public.lesson_content TO service_role;
ALTER TABLE public.lesson_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY lesson_content_read ON public.lesson_content FOR SELECT TO authenticated USING(public.course_access(course_id));
CREATE POLICY lesson_content_admin ON public.lesson_content FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE FUNCTION public.validate_academy_lesson() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF NOT EXISTS(SELECT 1 FROM public.courses c CROSS JOIN LATERAL jsonb_array_elements(c.data->'modules') m CROSS JOIN LATERAL jsonb_array_elements(m->'lessons') l WHERE c.id=new.course_id AND l->>'id'=new.lesson_id) THEN RAISE EXCEPTION 'Lección no válida'; END IF;RETURN new;END $$;
CREATE TRIGGER validate_progress BEFORE INSERT OR UPDATE ON public.lesson_progress FOR EACH ROW EXECUTE FUNCTION public.validate_academy_lesson();
CREATE TRIGGER validate_notes BEFORE INSERT OR UPDATE ON public.lesson_notes FOR EACH ROW EXECUTE FUNCTION public.validate_academy_lesson();