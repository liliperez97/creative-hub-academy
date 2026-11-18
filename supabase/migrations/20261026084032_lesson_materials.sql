CREATE TABLE public.lesson_materials (
  course_id text NOT NULL,
  lesson_id text NOT NULL,
  body text NOT NULL DEFAULT '' CHECK (length(body) <= 10000),
  file_path text CHECK (length(file_path) <= 500),
  file_name text CHECK (length(file_name) <= 255),
  file_kind text CHECK (file_kind IN ('video','descarga')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (course_id, lesson_id),
  FOREIGN KEY (course_id, lesson_id) REFERENCES public.lessons(course_id, id) ON DELETE CASCADE,
  CHECK ((file_path IS NULL) = (file_name IS NULL) AND (file_path IS NULL) = (file_kind IS NULL))
);
COMMENT ON TABLE public.lesson_materials IS 'Contenido privado de cada lección: texto y archivo (vídeo o descargable en Storage course-materials). Solo con acceso al curso';

INSERT INTO public.lesson_materials(course_id, lesson_id, body)
SELECT course_id, lesson_id, body FROM public.lesson_content;

INSERT INTO public.lesson_materials(course_id, lesson_id, file_path, file_name, file_kind)
SELECT DISTINCT ON (course_id, lesson_id) course_id, lesson_id, path, filename, kind
FROM public.lesson_assets ORDER BY course_id, lesson_id, id DESC
ON CONFLICT (course_id, lesson_id) DO UPDATE
  SET file_path = EXCLUDED.file_path, file_name = EXCLUDED.file_name, file_kind = EXCLUDED.file_kind;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_materials TO authenticated;
GRANT ALL ON public.lesson_materials TO service_role;
ALTER TABLE public.lesson_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY materials_read ON public.lesson_materials FOR SELECT TO authenticated
  USING (public.course_access(course_id));
CREATE POLICY materials_admin_insert ON public.lesson_materials FOR INSERT TO authenticated WITH CHECK (public.has_role((select auth.uid()),'admin'));
CREATE POLICY materials_admin_update ON public.lesson_materials FOR UPDATE TO authenticated USING (public.has_role((select auth.uid()),'admin')) WITH CHECK (public.has_role((select auth.uid()),'admin'));
CREATE POLICY materials_admin_delete ON public.lesson_materials FOR DELETE TO authenticated USING (public.has_role((select auth.uid()),'admin'));

DROP TABLE public.lesson_content;
DROP TABLE public.lesson_assets;