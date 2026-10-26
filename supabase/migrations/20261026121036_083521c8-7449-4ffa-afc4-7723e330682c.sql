BEGIN;
-- Regression assertions execute with real authenticated RLS and account roles.
SELECT set_config('request.jwt.claim.sub', (SELECT user_id::text FROM public.user_roles WHERE role='admin' LIMIT 1), true);
SET LOCAL ROLE authenticated;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.admin_student_profiles() p WHERE public.has_role(p.id,'admin')) THEN
    RAISE EXCEPTION 'Administrator accounts must never appear in Alumnado';
  END IF;
  IF (SELECT count(*) FROM public.admin_student_profiles()) <> (SELECT count(*) FROM public.profiles p WHERE NOT public.has_role(p.id,'admin')) THEN
    RAISE EXCEPTION 'Alumnado must retain all non-administrator profiles';
  END IF;
END;
$$;
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', (SELECT user_id::text FROM public.user_roles WHERE role='alumno' AND user_id NOT IN (SELECT user_id FROM public.user_roles WHERE role='admin') LIMIT 1), true);
SET LOCAL ROLE authenticated;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.admin_student_profiles()) THEN
    RAISE EXCEPTION 'Student accounts cannot read the administration roster';
  END IF;
END;
$$;
RESET ROLE;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.courses WHERE id ~ '^[0-9]+$' OR id <> slug) THEN
    RAISE EXCEPTION 'Existing course identifiers must use their title-related slugs';
  END IF;
  IF (SELECT count(*) FROM public.courses) <> 12 OR (SELECT count(*) FROM public.lessons) <> 78 OR (SELECT count(*) FROM public.lesson_progress) <> 9 OR (SELECT count(*) FROM public.enrollments) <> 2 OR (SELECT count(*) FROM public.lesson_notes) <> 1 THEN
    RAISE EXCEPTION 'Course migration must preserve existing course and student records';
  END IF;
END;
$$;
COMMIT;