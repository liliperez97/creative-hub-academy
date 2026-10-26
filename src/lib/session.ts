import { useAuth } from './auth';
import { supabase } from '@/integrations/supabase/client';
export type Role='alumno'|'admin';
export type Session={name:string;email:string;role:Role}|null;
export function useSession():Session{const {account}=useAuth();return account?{name:account.profile.full_name||'Creativa',email:account.user.email??'',role:account.role}:null;}
export async function setSession(s:Session){if(s===null)await supabase.auth.signOut();}
