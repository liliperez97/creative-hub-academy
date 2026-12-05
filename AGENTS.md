> [!IMPORTANT]
> Never commit directly to `main`: it is production and deploys to Vercel on every merge.
> Work on a `feature/`, `fix/` or `chore/` branch, open a Pull Request, test it on the
> Vercel Preview (staging), then merge. Do not rewrite published history (no force push,
> no amending or rebasing pushed commits). See "Flujo de trabajo con ramas" in README.md.
>
> Database changes go in a new file in `supabase/migrations`; never change the schema by hand.
> Local, Preview and production share one Supabase project: migrations and test data hit real data.
> The project is no longer edited in Lovable.

The app source was imported from the user's ZIP (creative-academy-hub-main). Keep the Lovable-generated Supabase integration files (`integrations/supabase/client.ts` with brokeredPreviewStorage, `client.server.ts`, `auth-middleware.ts`); `auth-attacher.ts` comes from the import and supplies the bearer-token function middleware in `src/start.ts`.

- Fetch the administrative student roster through `admin_student_profiles()` so Supabase excludes administrator accounts without broadening role-table visibility.
- Generate new persisted course keys through `courseTitleId`, insert new courses rather than overwriting a collision, and keep existing keys stable on title edits to preserve links and materials.
- Resolve catalog presentation defaults by slug; preserve existing course JSON on saves because legacyCourseId authorizes previously uploaded material paths after course-key migration.
- Apply the curated course cover set by slug in the catalog's presentation selector so public and signed-in views share imagery without changing persisted course data.
- Use Embla for the featured-course carousel to support touch dragging, looping and accessible arrow controls.
- Keep administrative student details as a full-page view within Alumnado with separate learning, access and support tabs; derive progress from unique existing lesson IDs rather than synthetic activity.
- Resolve teacher imagery through a shared name-based presentation registry so the homepage and course pages use the same individual image without changing persisted course records.
- Use a shared support panel and authenticated server functions for ticket conversations; RLS restricts replies to owners/admins and resolution to admins so both profiles show the same persisted state.

- Keep homepage editorial artwork static and separate from the heading so decorative imagery cannot overlap navigation or text.
- Show the homepage catalog as a grid whose cards open a full-screen course sheet (`?curso=<slug>`, motion `layoutId`); plain clicks open the sheet and the links still point to `/cursos/$slug`, the canonical page for direct links, emails and checkout returns. Homepage scroll animations live in `components/motion-kit.tsx` and respect reduced motion.
