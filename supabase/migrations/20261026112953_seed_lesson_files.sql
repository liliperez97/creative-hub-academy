INSERT INTO public.lesson_materials(course_id, lesson_id, file_path, file_name, file_kind)
SELECT l.course_id, l.id,
       l.course_id || CASE WHEN l.type = 'video' THEN '/muestra/video-de-muestra.mp4' ELSE '/muestra/material-de-muestra.pdf' END,
       CASE WHEN l.type = 'video' THEN 'video-de-muestra.mp4' ELSE 'material-de-muestra.pdf' END,
       l.type
FROM public.lessons l
WHERE l.type IN ('video','descarga')
ON CONFLICT (course_id, lesson_id) DO UPDATE
  SET file_path = EXCLUDED.file_path, file_name = EXCLUDED.file_name, file_kind = EXCLUDED.file_kind, updated_at = now()
  WHERE lesson_materials.file_path IS NULL;