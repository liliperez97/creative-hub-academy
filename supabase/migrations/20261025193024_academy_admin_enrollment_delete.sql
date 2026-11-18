GRANT DELETE ON public.enrollments TO authenticated;
GRANT ALL ON public.enrollments TO service_role;
COMMENT ON POLICY enroll_admin ON public.enrollments IS 'Only verified administrators may create, update, or delete enrollments; students are read-only owners';