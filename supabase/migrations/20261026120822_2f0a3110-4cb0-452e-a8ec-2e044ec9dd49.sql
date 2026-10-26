BEGIN;
CREATE OR REPLACE FUNCTION public.admin_student_profiles()
RETURNS SETOF public.profiles
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public
AS $$
  SELECT p.* FROM public.profiles p
  WHERE public.has_role(auth.uid(), 'admin'::public.app_role)
    AND NOT public.has_role(p.id, 'admin'::public.app_role)
  ORDER BY p.created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.admin_student_profiles() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_student_profiles() TO authenticated, service_role;

-- Cascade all course-key changes, including composite lesson relationships.
DO $$
DECLARE fk record;
BEGIN
  FOR fk IN
    SELECT conrelid::regclass AS relation, conname, pg_get_constraintdef(oid) AS definition
    FROM pg_constraint
    WHERE contype='f'
      AND confrelid IN ('public.courses'::regclass,'public.lessons'::regclass,'public.course_sections'::regclass)
  LOOP
    IF position('ON UPDATE CASCADE' IN fk.definition) = 0 THEN
      EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I',fk.relation,fk.conname);
      EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I %s ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED',fk.relation,fk.conname,fk.definition);
    ELSE
      EXECUTE format('ALTER TABLE %s ALTER CONSTRAINT %I DEFERRABLE INITIALLY DEFERRED',fk.relation,fk.conname);
    END IF;
  END LOOP;
END;
$$;

-- Keep the previous key only as a reference for already-uploaded storage paths.
UPDATE public.courses
SET data = data || jsonb_build_object('legacyCourseId',id), id = slug
WHERE id ~ '^[0-9]+$';

CREATE OR REPLACE FUNCTION public.course_access(cid text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(),'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.enrollments e
      JOIN public.courses c ON c.id=e.course_id
      WHERE e.user_id=auth.uid()
        AND (c.id=cid OR c.data->>'legacyCourseId'=cid)
        AND NOT e.revoked AND (e.payment_status='paid' OR e.manual_grant)
    );
$$;
COMMIT;