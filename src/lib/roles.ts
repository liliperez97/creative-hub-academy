import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Comprueba en Supabase si el usuario tiene el rol de administración. Un error cuenta como "no". */
export async function isAdmin(db: SupabaseClient<Database>, userId: string): Promise<boolean> {
  const { data, error } = await db.rpc("has_role", { _user_id: userId, _role: "admin" });
  return !error && data === true;
}
