import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { BookOpen, Users, BarChart3 } from "lucide-react";
import { authOptions, mayEnterAdmin } from "@/lib/auth-state";
import { SiteHeader, Gate } from "@/components/site";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({context}) => { const account=await context.queryClient.fetchQuery(authOptions); if(!account) throw redirect({to:"/login"}); if(!mayEnterAdmin(account.role)) throw redirect({to:"/mi-cuenta"}); },
  head: () => ({ meta: [{ title: "Administración — Academia Creativa" }, { name: "description", content: "Gestión de cursos, alumnos y ventas." }, { property: "og:title", content: "Administración — Academia Creativa" }, { property: "og:description", content: "Gestión de cursos, alumnos y ventas." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Cursos", icon: BookOpen, exact: true },
  { to: "/admin/alumnos", label: "Alumnado", icon: Users, exact: false },
  { to: "/admin/ventas", label: "Métricas / Ventas", icon: BarChart3, exact: false },
] as const;

function AdminLayout() {
  return (
    <>
      <SiteHeader />
      <Gate need="admin">
        <div className="container-app grid gap-6 py-6 md:grid-cols-[200px_1fr] md:py-10">
          <nav className="-mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-col md:px-0">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} activeOptions={{ exact: n.exact }}
                className="flex shrink-0 items-center gap-2 rounded-md px-4 py-3 text-sm font-medium hover:bg-secondary"
                activeProps={{ className: "bg-primary text-primary-foreground hover:bg-primary" }}>
                <n.icon className="h-4 w-4" />{n.label}
              </Link>
            ))}
          </nav>
          <div className="min-w-0"><Outlet /></div>
        </div>
      </Gate>
    </>
  );
}
