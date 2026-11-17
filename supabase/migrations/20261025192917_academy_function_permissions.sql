REVOKE EXECUTE ON FUNCTION public.on_academy_signup() FROM PUBLIC,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.limit_support_submission() FROM PUBLIC,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.course_access(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.course_access(text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated;
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT _user_id=auth.uid() AND EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;