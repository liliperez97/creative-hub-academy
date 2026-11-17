import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { loadAuthAccount } from "./auth-state";
import { useAuth } from "./auth";
import { listCatalog, listOwnedCatalog } from "./catalog.functions";
import { COURSES } from "./data";
export const catalogOptions = queryOptions({ queryKey: ["catalog"], queryFn: () => listCatalog() });
export function useCatalog() {
  const account = useAccount();
  return useQuery({
    queryKey: ["catalog", account.data?.user.id ?? "public"],
    queryFn: () => (account.data ? listOwnedCatalog() : listCatalog()),
    select: (courses) =>
      courses.map((course) => ({
        ...course,
        cover: COURSES.find((base) => base.slug === course.slug)?.cover ?? course.cover,
      })),
  });
}
export const accountOptions = queryOptions({
  queryKey: ["account"],
  queryFn: async () => {
    const auth = await loadAuthAccount();
    if (!auth) return null;
    const { user } = auth;
    const [e, progress, notes] = await Promise.all([
      supabase.from("enrollments").select("*").eq("user_id", user.id),
      supabase.from("lesson_progress").select("*").eq("user_id", user.id),
      supabase.from("lesson_notes").select("*").eq("user_id", user.id),
    ]);
    for (const res of [e, progress, notes]) if (res.error) throw res.error;
    return {
      ...auth,
      enrollments: e.data ?? [],
      progress: progress.data ?? [],
      notes: notes.data ?? [],
    };
  },
});
export function useAccount() {
  const auth = useAuth();
  return useQuery({ ...accountOptions, enabled: !auth.loading && !!auth.account });
}
export const canAccess = (e: { payment_status: string; manual_grant: boolean; revoked: boolean }) =>
  !e.revoked && (e.payment_status === "paid" || e.manual_grant);
export function meta(title: string, description: string) {
  const t = `${title} — Academia Creativa`;
  return {
    meta: [
      { title: t },
      { name: "description", content: description },
      { property: "og:title", content: t },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
