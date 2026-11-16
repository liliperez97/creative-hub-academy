<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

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
