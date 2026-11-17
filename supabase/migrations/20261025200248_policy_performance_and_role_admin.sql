ALTER POLICY courses_admin ON public.courses USING (public.has_role((select auth.uid()),'admin')) WITH CHECK (public.has_role((select auth.uid()),'admin'));
ALTER POLICY enroll_admin ON public.enrollments USING (public.has_role((select auth.uid()),'admin')) WITH CHECK (public.has_role((select auth.uid()),'admin'));
ALTER POLICY enroll_self ON public.enrollments USING (user_id = (select auth.uid()));
ALTER POLICY assets_admin ON public.lesson_assets USING (public.has_role((select auth.uid()),'admin')) WITH CHECK (public.has_role((select auth.uid()),'admin'));
ALTER POLICY lesson_content_admin ON public.lesson_content USING (public.has_role((select auth.uid()),'admin')) WITH CHECK (public.has_role((select auth.uid()),'admin'));
ALTER POLICY notes_self ON public.lesson_notes USING (user_id = (select auth.uid()) AND public.course_access(course_id)) WITH CHECK (user_id = (select auth.uid()) AND public.course_access(course_id));
ALTER POLICY progress_admin_read ON public.lesson_progress USING (public.has_role((select auth.uid()),'admin'));
ALTER POLICY progress_self ON public.lesson_progress USING (user_id = (select auth.uid()) AND public.course_access(course_id)) WITH CHECK (user_id = (select auth.uid()) AND public.course_access(course_id));
ALTER POLICY profile_admin_delete ON public.profiles USING (public.has_role((select auth.uid()),'admin'));
ALTER POLICY profile_admin_insert ON public.profiles WITH CHECK (public.has_role((select auth.uid()),'admin'));
ALTER POLICY profile_admin_update ON public.profiles USING (public.has_role((select auth.uid()),'admin')) WITH CHECK (public.has_role((select auth.uid()),'admin'));
ALTER POLICY profile_read ON public.profiles USING (id = (select auth.uid()) OR public.has_role((select auth.uid()),'admin'));
ALTER POLICY profile_update ON public.profiles USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
ALTER POLICY support_insert ON public.support_submissions WITH CHECK (user_id = (select auth.uid()));
ALTER POLICY support_read ON public.support_submissions USING (user_id = (select auth.uid()) OR public.has_role((select auth.uid()),'admin'));
ALTER POLICY roles_self ON public.user_roles USING (user_id = (select auth.uid()));
CREATE INDEX IF NOT EXISTS enrollments_course_id_idx ON public.enrollments(course_id);
CREATE INDEX IF NOT EXISTS lesson_assets_course_id_idx ON public.lesson_assets(course_id);
CREATE INDEX IF NOT EXISTS lesson_notes_course_id_idx ON public.lesson_notes(course_id);
CREATE INDEX IF NOT EXISTS lesson_progress_course_id_idx ON public.lesson_progress(course_id);
CREATE INDEX IF NOT EXISTS support_submissions_user_id_idx ON public.support_submissions(user_id);
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS assigned_at timestamptz NOT NULL DEFAULT now();
CREATE SCHEMA IF NOT EXISTS gestion;
REVOKE ALL ON SCHEMA gestion FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE VIEW gestion.cuentas AS
SELECT u.email,
       p.full_name AS nombre,
       CASE WHEN bool_or(r.role = 'admin') THEN 'admin' ELSE 'alumno' END AS rol,
       max(r.assigned_at) FILTER (WHERE r.role = 'admin') AS admin_desde,
       u.created_at AS alta,
       u.email_confirmed_at IS NOT NULL AS email_confirmado
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
LEFT JOIN public.user_roles r ON r.user_id = u.id
GROUP BY u.id, u.email, p.full_name, u.created_at, u.email_confirmed_at;
REVOKE ALL ON gestion.cuentas FROM PUBLIC, anon, authenticated;
COMMENT ON VIEW gestion.cuentas IS 'Solo lectura. Para cambiar un rol: SELECT public.set_user_role(''email'', ''admin'' | ''alumno'');';