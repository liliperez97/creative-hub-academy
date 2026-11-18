REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE(name,full_name,bio) ON public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.sync_academy_profile_email() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.profiles SET email = NEW.email WHERE id = NEW.id;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_academy_profile_email() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS academy_email_sync ON auth.users;
CREATE TRIGGER academy_email_sync AFTER UPDATE OF email ON auth.users FOR EACH ROW WHEN (OLD.email IS DISTINCT FROM NEW.email) EXECUTE FUNCTION public.sync_academy_profile_email();

CREATE OR REPLACE FUNCTION public.set_user_role(_email text,_role public.app_role) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target uuid;
BEGIN
  SELECT id INTO target FROM auth.users WHERE lower(email) = lower(trim(_email));
  IF target IS NULL THEN RAISE EXCEPTION 'No existe ninguna cuenta con el email %', _email; END IF;
  INSERT INTO public.user_roles(user_id,role) VALUES(target,'alumno') ON CONFLICT DO NOTHING;
  IF _role = 'admin' THEN
    INSERT INTO public.user_roles(user_id,role) VALUES(target,'admin') ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.user_roles WHERE user_id = target AND role = 'admin';
  END IF;
  RETURN format('%s ahora tiene el rol %s', _email, _role);
END;
$$;
REVOKE ALL ON FUNCTION public.set_user_role(text,public.app_role) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.set_user_role(text,public.app_role) TO service_role;

CREATE OR REPLACE FUNCTION public.limit_support_submission() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF (SELECT count(*) FROM public.support_submissions WHERE user_id=NEW.user_id AND created_at>now()-interval '1 hour')>=5 THEN
    RAISE EXCEPTION 'Has alcanzado el límite de incidencias. Inténtalo de nuevo más tarde.';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.limit_support_submission() FROM PUBLIC,anon,authenticated;

INSERT INTO storage.buckets(id,name,public) VALUES('course-materials','course-materials',false) ON CONFLICT (id) DO NOTHING;