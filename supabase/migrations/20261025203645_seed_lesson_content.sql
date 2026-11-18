INSERT INTO public.lesson_content(course_id, lesson_id, body)
SELECT l.course_id, l.id,
       format(E'%s\n\nContenido de muestra de esta lección de «%s». Aquí irá el texto definitivo del curso: explicaciones, ejemplos y el ejercicio práctico de la sección.', l.title, c.title)
FROM public.lessons l
JOIN public.courses c ON c.id = l.course_id
WHERE l.type = 'texto'
ON CONFLICT (course_id, lesson_id) DO NOTHING;