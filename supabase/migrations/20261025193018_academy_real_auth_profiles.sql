ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT '';
UPDATE public.profiles SET full_name = name;
COMMENT ON COLUMN public.profiles.name IS 'Compatibility display name synchronized with full_name';
COMMENT ON TABLE public.user_roles IS 'Authoritative protected roles; never stored in editable profiles or auth metadata';
CREATE OR REPLACE FUNCTION public.sync_academy_profile_name() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.full_name := coalesce(nullif(NEW.full_name,''),NEW.name,'');
    NEW.name := NEW.full_name;
  ELSIF NEW.full_name IS DISTINCT FROM OLD.full_name THEN
    NEW.name := NEW.full_name;
  ELSIF NEW.name IS DISTINCT FROM OLD.name THEN
    NEW.full_name := NEW.name;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER academy_profile_name BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.sync_academy_profile_name();
CREATE OR REPLACE FUNCTION public.on_academy_signup() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles(id,name,full_name,email) VALUES(NEW.id,left(coalesce(NEW.raw_user_meta_data->>'full_name',NEW.raw_user_meta_data->>'name',''),100),left(coalesce(NEW.raw_user_meta_data->>'full_name',NEW.raw_user_meta_data->>'name',''),100),NEW.email);
  INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'alumno');
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.on_academy_signup() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.sync_academy_profile_name() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON public.profiles FROM anon;
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT SELECT,INSERT,DELETE ON public.profiles TO authenticated;
GRANT UPDATE(name,full_name,bio,email) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profile_admin_insert ON public.profiles FOR INSERT TO authenticated WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY profile_admin_update ON public.profiles FOR UPDATE TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY profile_admin_delete ON public.profiles FOR DELETE TO authenticated USING(public.has_role(auth.uid(),'admin'));
REVOKE ALL ON public.user_roles FROM anon,authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_submissions ENABLE ROW LEVEL SECURITY;