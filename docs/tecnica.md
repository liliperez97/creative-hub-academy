# Documentación técnica

Para cualquier desarrollador que tenga que mantener o ampliar Academia Creativa. Complementa el [README](../README.md), que tiene la versión corta para arrancar y el flujo de ramas.

**Contenido**

1. [Arquitectura](#1-arquitectura)
2. [Base de datos](#2-base-de-datos)
3. [Variables de entorno](#3-variables-de-entorno)
4. [Arrancar el proyecto en local](#4-arrancar-el-proyecto-en-local)
5. [Decisiones técnicas](#5-decisiones-técnicas)

---

## 1. Arquitectura

### Tecnologías

| Capa                            | Tecnología                                                    | Para qué                                                                  |
| ------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Interfaz                        | React 19, Tailwind CSS 4, shadcn/ui (Radix), Motion, Recharts | Páginas, componentes, animaciones de la portada y gráficos de Métricas    |
| Framework                       | TanStack Start, TanStack Router y TanStack Query              | Rutas por archivo, renderizado en servidor, funciones de servidor y caché |
| Build                           | Vite 8 y Nitro (preset `vercel`)                              | Empaqueta el cliente y el servidor para Vercel                            |
| Base de datos, login y archivos | Supabase: Postgres, Auth y Storage                            | Datos, cuentas, permisos (RLS) y materiales de las lecciones              |
| Pagos                           | Stripe Checkout y webhooks                                    | Página de pago, códigos promocionales y confirmación del pago             |
| Emails                          | Resend, con plantillas escritas en React                      | Bienvenida, confirmación de compra y recordatorio de actividad            |
| Validación                      | Zod 4                                                         | Datos que llegan a las funciones de servidor y formularios                |
| Tests                           | Vitest y Testing Library                                      | Lógica de pagos, emails, progreso, soporte, roles…                        |
| Hosting                         | Vercel                                                        | Producción (`main`), staging (`staging`) y una Preview por rama           |
| Código                          | GitHub (`liliperez97/creative-hub-academy`, privado)          | Repositorio, Pull Requests e integración con Vercel                       |

### Cómo se conectan

```mermaid
flowchart LR
  subgraph Navegador
    UI["React<br/>(páginas y panel)"]
  end
  subgraph Vercel["Vercel · servidor de la app"]
    SSR["TanStack Start<br/>renderizado en servidor"]
    FN["Funciones de servidor<br/>catálogo · checkout · soporte · emails"]
    WH["/api/stripe/webhook"]
  end
  subgraph Supabase
    AUTH["Auth"]
    DB[("Postgres + RLS")]
    ST["Storage<br/>course-materials"]
  end
  STRIPE["Stripe Checkout"]
  RESEND["Resend"]

  UI -- "login, lecturas y escrituras<br/>con la sesión del usuario" --> AUTH
  UI -- "consultas con RLS" --> DB
  UI -- "subida y descarga<br/>de materiales" --> ST
  UI --> SSR
  UI -- "llamadas con token" --> FN
  FN -- "clave publishable + token<br/>o service_role" --> DB
  FN -- "crea la sesión de pago" --> STRIPE
  UI -- "redirige a pagar" --> STRIPE
  STRIPE -- "checkout.session.completed<br/>(firmado)" --> WH
  WH -- "registra la compra" --> DB
  WH -- "confirmación de compra" --> RESEND
  FN -- "bienvenida, recordatorio,<br/>pruebas" --> RESEND
```

**Flujo de una compra**, que es lo más delicado del sistema:

1. El alumno pulsa «Comprar». La función `startCheckout` (`src/lib/checkout.functions.ts`) lee el precio **de la base de datos**, crea una sesión de Stripe Checkout con el usuario y el curso en `metadata`, y redirige a Stripe.
2. Stripe cobra y llama al webhook `/api/stripe/webhook` con el evento `checkout.session.completed`. El webhook comprueba la firma (`STRIPE_WEBHOOK_SECRET`) y llama a `fulfillOrder` (`src/lib/payments.server.ts`).
3. Al mismo tiempo, el alumno vuelve a `/compra/exito`. Esa página llama a `confirmCheckout`, que consulta el pago directamente a Stripe y llama a la **misma** `fulfillOrder`. Así el acceso es inmediato aunque el webhook tarde.
4. `fulfillOrder` hace un `upsert` en `enrollments` por usuario + curso, guarda `stripe_session_id`, el importe cobrado y el código de descuento, y envía la confirmación con `sendOnce` (ver [decisiones](#5-decisiones-técnicas)).

### Dónde está cada cosa

```
src/
├── routes/                     Una página por archivo (TanStack Router)
│   ├── index.tsx               /                    Portada y catálogo
│   ├── cursos.$slug.tsx        /cursos/:slug        Página pública del curso y botón de compra
│   ├── login.tsx               /login               Acceso y registro
│   ├── reset-password.tsx      /reset-password      Nueva contraseña (desde el enlace de recuperación)
│   ├── demo.$role.tsx          /demo/alumno|admin   Demo con datos ficticios
│   ├── api/stripe/webhook.ts   /api/stripe/webhook  Webhook de Stripe
│   └── _authenticated/         Exigen sesión
│       ├── mi-cuenta.index.tsx       Panel del alumno: cursos, perfil, soporte
│       ├── mi-cuenta.$slug.tsx       Reproductor del curso: lecciones, progreso, notas
│       ├── compra.exito.tsx          Vuelta de Stripe: activa el acceso
│       ├── admin.tsx                 Menú de administración (solo rol admin)
│       ├── admin.index.tsx           Cursos: lista, publicar y pausar
│       ├── admin.cursos.$id.tsx      Editor de curso y temario, subida de materiales
│       ├── admin.alumnos.tsx         Alumnado: búsqueda, detalle, accesos, incidencias
│       ├── admin.ventas.tsx          Métricas y ventas
│       └── admin.emails.tsx          Plantillas y recordatorios
├── lib/
│   ├── catalog.functions.ts    Leer y guardar el catálogo (servidor)
│   ├── checkout.functions.ts   Iniciar y confirmar una compra (servidor)
│   ├── payments.server.ts      fulfillOrder: registrar la compra (solo servidor)
│   ├── stripe-webhook.ts       Verificación de la firma de Stripe
│   ├── support.functions.ts    Incidencias y respuestas (servidor)
│   ├── emails.functions.ts     Bienvenida, recordatorios y pruebas (servidor)
│   ├── emails/                 Plantillas, envío con Resend, sendOnce, detección de inactivos
│   ├── data.ts                 Tipos, portadas y textos de presentación de cada curso (por slug)
│   ├── teachers.ts             Fotos de los profesores (por nombre)
│   ├── student-progress.ts     Cálculo del progreso de un alumno
│   └── auth*.ts(x), roles.ts   Sesión y roles
├── components/                 site.tsx (cabecera, pie, Gate), course-catalog, motion-kit, support-panel, ui/
├── assets/                     Portadas, fotos y vídeos de las portadas (cover-videos/<slug>.mp4)
├── integrations/supabase/      Clientes de Supabase (navegador y servidor), middleware de auth y tipos generados
└── test/                       Tests de Vitest

supabase/migrations/            Esquema completo de la base de datos, en orden
vercel.json                     Comando de instalación y build para Vercel
.env.example                    Lista de variables de entorno, explicadas
```

**Datos de presentación y datos persistidos.** La tabla `courses` guarda lo que se edita desde el panel (título, precio, categoría, estado, temario y un JSON `data` con descripción, profesor, etc.). Las portadas, los vídeos y las fotos de profesores **no** están en la base de datos: se resuelven en el código por el `slug` del curso (`src/lib/data.ts`, `src/assets/cover-videos/`) y por el nombre del profesor (`src/lib/teachers.ts`). Un curso nuevo usa una portada genérica hasta que se añade la suya en el código.

---

## 2. Base de datos

Postgres en Supabase (proyecto `wlrulrmxmrspwcnuvziz`). Todo el esquema está en [`supabase/migrations`](../supabase/migrations): es la fuente de verdad.

### Modelo de datos

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "id"
  AUTH_USERS ||--o{ USER_ROLES : "user_id"
  PROFILES ||--o{ ENROLLMENTS : "user_id"
  COURSES ||--o{ ENROLLMENTS : "course_id"
  COURSES ||--o{ COURSE_SECTIONS : "course_id"
  COURSE_SECTIONS ||--o{ LESSONS : "course_id + section_id"
  LESSONS ||--o| LESSON_MATERIALS : "course_id + lesson_id"
  LESSONS ||--o{ LESSON_PROGRESS : "course_id + lesson_id"
  LESSONS ||--o{ LESSON_NOTES : "course_id + lesson_id"
  PROFILES ||--o{ LESSON_PROGRESS : "user_id"
  PROFILES ||--o{ LESSON_NOTES : "user_id"
  PROFILES ||--o{ SUPPORT_SUBMISSIONS : "user_id"
  SUPPORT_SUBMISSIONS ||--o{ SUPPORT_REPLIES : "submission_id"
  PROFILES ||--o{ SUPPORT_REPLIES : "user_id"

  AUTH_USERS {
    uuid id PK
    text email
  }
  PROFILES {
    uuid id PK "= auth.users.id"
    text name
    text email
    text bio
    timestamptz created_at
    timestamptz welcome_email_sent_at
  }
  USER_ROLES {
    uuid user_id FK
    app_role role "alumno | admin"
    timestamptz assigned_at
  }
  COURSES {
    text id PK
    text slug UK
    text title
    text category
    numeric price
    text status "publicado | pausado"
    jsonb data "descripción, profesor, entregables…"
    timestamptz updated_at
  }
  COURSE_SECTIONS {
    text course_id PK
    text id PK
    text title
    int position
  }
  LESSONS {
    text course_id PK
    text id PK
    text section_id FK
    text title
    text type "video | texto | descarga"
    text duration
    int position
  }
  LESSON_MATERIALS {
    text course_id PK
    text lesson_id PK
    text body "texto privado"
    text file_path "ruta en Storage"
    text file_name
    text file_kind
  }
  ENROLLMENTS {
    uuid id PK
    uuid user_id FK
    text course_id FK
    text payment_status "paid | pending"
    bool manual_grant
    bool revoked
    timestamptz purchased_at
    text stripe_session_id UK
    numeric amount_paid
    text discount_code
    numeric discount_amount
    timestamptz confirmation_email_sent_at
    timestamptz last_accessed_at
    timestamptz reminder_sent_at
  }
  LESSON_PROGRESS {
    uuid user_id FK
    text course_id FK
    text lesson_id FK
    timestamptz completed_at
  }
  LESSON_NOTES {
    uuid user_id FK
    text course_id FK
    text lesson_id FK
    text body
  }
  SUPPORT_SUBMISSIONS {
    uuid id PK
    uuid user_id FK
    text subject
    text message
    text status "open | resolved"
    timestamptz resolved_at
  }
  SUPPORT_REPLIES {
    uuid id PK
    uuid submission_id FK
    uuid user_id FK
    text message
  }
```

Claves que conviene conocer:

- **`enrollments` tiene una fila por usuario y curso** (`UNIQUE (user_id, course_id)`). Comprar de nuevo un curso o dar acceso manual reutiliza esa fila. `stripe_session_id` es único: el mismo pago nunca crea dos compras.
- **Un alumno tiene acceso a un curso** si su fila no está revocada (`revoked = false`) y está pagada (`payment_status = 'paid'`) o tiene acceso manual (`manual_grant = true`). Lo decide la función `course_access(course_id)`, que usan las políticas de seguridad.
- **Los IDs de curso son texto** generados a partir del título (`courseTitleId`) y no cambian aunque se edite el título, para no romper enlaces ni rutas de materiales.

### Seguridad (RLS)

Todas las tablas tienen Row Level Security. Resumen:

| Tabla                                    | Visitante          | Alumno                                      | Admin                                                 |
| ---------------------------------------- | ------------------ | ------------------------------------------- | ----------------------------------------------------- |
| `courses`, `course_sections`, `lessons`  | Lee los publicados | Además, los que tiene aunque estén pausados | Todo                                                  |
| `lesson_materials`                       | —                  | Lee los de sus cursos con acceso            | Todo                                                  |
| `enrollments`                            | —                  | Lee las suyas (no puede escribir)           | Todo                                                  |
| `lesson_progress`                        | —                  | El suyo, solo en cursos con acceso          | Lee                                                   |
| `lesson_notes`                           | —                  | Las suyas, solo en cursos con acceso        | No las ve (son privadas)                              |
| `support_submissions`, `support_replies` | —                  | Las suyas; responde mientras estén abiertas | Todas; solo admin resuelve                            |
| `profiles`                               | —                  | Lee y edita su perfil                       | Todo                                                  |
| `user_roles`                             | —                  | Lee su rol                                  | Solo con `set_user_role` y `admin_student_profiles()` |

### Funciones de la base de datos

| Función                                          | Para qué                                                                                                   |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `has_role(user, role)`                           | Comprueba el rol. La usan las políticas.                                                                   |
| `course_access(course_id)`                       | ¿El usuario actual tiene acceso al curso?                                                                  |
| `set_user_role(email, role)`                     | Cambia el rol de una cuenta. Se ejecuta en el SQL Editor (ver [paso 6](#4-arrancar-el-proyecto-en-local)). |
| `admin_student_profiles()`                       | Lista de alumnos para el panel, sin las cuentas de administración.                                         |
| `touch_course(course_id)`                        | Guarda `last_accessed_at` cuando el alumno abre un curso (el alumno no puede escribir en `enrollments`).   |
| `on_academy_signup` y `sync_*`                   | Triggers: crean el perfil y el rol `alumno` al registrarse y sincronizan nombre y email.                   |
| `validate_support_*`, `limit_support_submission` | Triggers de incidencias: estados válidos y límite de envíos.                                               |

### Storage

Bucket privado **`course-materials`**. Ruta: `<course_id>/<lesson_id>/<uuid>-<nombre>`. Solo lo descarga quien tiene acceso al curso, con URLs firmadas. Límite de 50 MB por archivo en el editor.

### Cambiar el esquema

1. Crea un archivo nuevo en `supabase/migrations` con el formato `AAAAMMDDHHMMSS_descripcion.sql`.
2. Revísalo en el Pull Request.
3. Aplícalo (`npx supabase db push` o desde el SQL Editor) **sabiendo que se aplica sobre los datos reales**: todos los entornos comparten la base de datos.
4. Regenera los tipos: `npx supabase gen types typescript --project-id wlrulrmxmrspwcnuvziz > src/integrations/supabase/types.ts`.

Nunca se cambia el esquema a mano desde el panel de Supabase.

---

## 3. Variables de entorno

La lista completa, con explicaciones, está en [`.env.example`](../.env.example). Se configuran en dos sitios:

- **En local**: archivo `.env` (no está en git).
- **En Vercel**: proyecto `creative-hub-academy` → **Settings → Environment Variables**. _Production_ se usa en `main`; _Preview_ en staging y en las ramas.

| Variable                                                    | Servicio | Secreta | Dónde se obtiene                                                       |           Local            |       Production        |  Preview / staging  | Notas                                           |
| ----------------------------------------------------------- | -------- | :-----: | ---------------------------------------------------------------------- | :------------------------: | :---------------------: | :-----------------: | ----------------------------------------------- |
| `SUPABASE_URL`, `VITE_SUPABASE_URL`                         | Supabase |   No    | Supabase → Project Settings → API                                      |             ✓              |            ✓            |          ✓          | Mismo valor en todos                            |
| `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase |   No    | Supabase → Project Settings → API Keys (publishable)                   |             ✓              |            ✓            |          ✓          | Mismo valor en todos                            |
| `SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PROJECT_ID`           | Supabase |   No    | `wlrulrmxmrspwcnuvziz`                                                 |             ✓              |            ✓            |          ✓          |                                                 |
| `SUPABASE_SERVICE_ROLE_KEY`                                 | Supabase | **Sí**  | Supabase → Project Settings → API Keys (secret / service_role)         |             ✓              |            ✓            |          ✓          | Salta la RLS. Solo servidor. Marcar _Sensitive_ |
| `STRIPE_SECRET_KEY`                                         | Stripe   | **Sí**  | Stripe → Developers → API keys (`sk_test_…`, después `sk_live_…`)      |             ✓              |            ✓            |          ✓          | Ahora en modo test en todos                     |
| `STRIPE_WEBHOOK_SECRET`                                     | Stripe   | **Sí**  | Stripe → Developers → Webhooks → endpoint → Signing secret (`whsec_…`) | Opcional (`stripe listen`) |  Webhook de producción  | Webhook de staging  | **Distinto en cada entorno**                    |
| `RESEND_API_KEY`                                            | Resend   | **Sí**  | Resend → API Keys (permiso _Sending access_)                           |             ✓              |            ✓            |          ✓          | Sin comillas                                    |
| `EMAIL_FROM`                                                | Resend   |   No    | Remitente con el dominio verificado en Resend                          |             —              |   Cuando haya dominio   | Cuando haya dominio | Vacía: `onboarding@resend.dev`                  |
| `EMAIL_TEST_TO`                                             | Resend   |   No    | El email de la cuenta de Resend                                        |             ✓              | ✓ (hasta tener dominio) |          ✓          | Desvía **todos** los emails a esa dirección     |
| `SITE_URL`                                                  | —        |   No    | La URL pública de la web                                               |             —              |        Opcional         |          —          | Vacía: se usa la URL de la petición             |

Webhooks de Stripe configurados (Developers → Webhooks, evento `checkout.session.completed`):

- Producción: `https://creative-hub-academy.vercel.app/api/stripe/webhook`
- Staging: `https://creative-hub-academy-git-staging-lili-perez-builder.vercel.app/api/stripe/webhook`

Además, en Supabase → **Authentication → URL Configuration** tienen que estar permitidas las URLs de producción y de las Previews de Vercel (y `http://localhost:8080` para trabajar en local), para que funcionen los enlaces de confirmación y de recuperación de contraseña. Si se cambia de dominio, hay que añadirlo ahí.

Al cambiar una variable en Vercel hay que **volver a desplegar** (Deployments → ⋯ → Redeploy) para que se aplique.

---

## 4. Arrancar el proyecto en local

**Requisitos**: Node.js 22.15 o superior (recomendado 24), Git, acceso de lectura al repositorio en GitHub y las claves del proyecto de Supabase (las da quien administra las cuentas, ver [entrega al cliente](entrega-al-cliente.md#1-lista-de-accesos)).

1. **Clonar e instalar**

   ```bash
   git clone https://github.com/liliperez97/creative-hub-academy.git
   cd creative-hub-academy
   npm install
   ```

   Vercel instala con Bun (`bun.lock`); en local sirve npm o `bun install`.

2. **Variables de entorno**

   ```bash
   cp .env.example .env
   ```

   Rellena al menos las de Supabase. Para probar pagos, `STRIPE_SECRET_KEY` (de test). Para emails, `RESEND_API_KEY` y `EMAIL_TEST_TO`.

3. **Arrancar**

   ```bash
   npm run dev:local
   ```

   Abre http://localhost:8080. `dev:local` carga `.env` también en el servidor y usa los certificados del sistema (necesario detrás de un proxy de empresa). Con `npm run dev` el catálogo falla con «Catálogo no disponible».

4. **(Opcional) Recibir webhooks de Stripe en local**

   ```bash
   stripe listen --forward-to localhost:8080/api/stripe/webhook
   ```

   Copia el `whsec_…` que muestra en `STRIPE_WEBHOOK_SECRET` y reinicia. Sin esto, la compra se activa igualmente desde la página de éxito.

5. **Crear una cuenta de prueba** en `/login`. Todas las cuentas nuevas son de alumno.

6. **Hacerte administrador**, en Supabase → SQL Editor:

   ```sql
   select public.set_user_role('tu@email.com', 'admin');
   ```

7. **Comprobar que todo va bien**

   ```bash
   npm test            # Tests
   npx tsc --noEmit    # Tipos
   npm run lint        # Linter
   npm run build       # Build de producción
   ```

8. **Trabajar con ramas.** Nunca directamente en `main`: rama `feature/…`, `fix/…` o `chore/…` → Pull Request → probar en la Preview (y en staging si toca pagos o emails) → merge. Detalles en el [README](../README.md#flujo-de-trabajo-con-ramas).

> **Cuidado:** local, Previews, staging y producción usan **la misma base de datos**. Lo que hagas en local (registrar cuentas, comprar, dar accesos, aplicar migraciones) afecta a los datos reales. Usa cuentas de prueba propias.

Tarjetas de prueba de Stripe: `4242 4242 4242 4242` (aceptada) y `4000 0000 0000 0002` (rechazada), con cualquier fecha futura y CVC.

---

## 5. Decisiones técnicas

### 5.1 El webhook de Stripe es la fuente de verdad, con la página de éxito como respaldo

**Decisión.** El acceso a un curso solo se concede cuando el servidor ha confirmado el pago con Stripe: o por el webhook firmado, o porque la página de éxito consulta la sesión de pago a Stripe. Las dos vías llaman a la misma `fulfillOrder`, que es idempotente gracias a `stripe_session_id` único y al `upsert` por usuario + curso.

**Por qué.** Fiarse de la redirección del navegador permitiría dar acceso sin pagar. Fiarse solo del webhook haría esperar al alumno si Stripe tarda. Stripe reenvía los webhooks si fallan, así que procesar el mismo pago varias veces no puede duplicar compras ni emails. El precio se lee siempre de la base de datos, nunca del navegador.

### 5.2 Los permisos viven en la base de datos (RLS), no en la interfaz

**Decisión.** Quién ve qué lo deciden las políticas de Supabase (`course_access`, `has_role`), no solo los botones del panel. El alumno no puede escribir en `enrollments`; los materiales están en un bucket privado. Lo que necesita saltarse la RLS (registrar una compra, enviar emails) se hace en funciones de servidor con la `service_role`, que nunca llega al navegador.

**Por qué.** La app habla con Supabase directamente desde el navegador. Si la seguridad estuviera solo en la interfaz, cualquiera con la clave pública podría leer lecciones privadas o darse acceso. Con RLS, aunque alguien manipule el navegador, la base de datos no le devuelve lo que no le corresponde.

### 5.3 Una única base de datos para todos los entornos

**Decisión.** Local, Previews, staging y producción usan el mismo proyecto de Supabase. Staging se diferencia de producción en el código desplegado y en sus variables (webhook de Stripe propio, `EMAIL_TEST_TO`), no en los datos.

**Por qué.** Es una academia pequeña, con un único proyecto de Supabase en el plan actual. Un segundo proyecto duplica configuración, coste y migraciones. **Coste de la decisión:** las pruebas dejan datos reales y las migraciones se aplican directamente sobre producción. Si el negocio crece, las migraciones de `supabase/migrations` permiten crear un proyecto de staging desde cero (`npx supabase db push`).

### 5.4 Emails desde el servidor de la app, una sola vez, con `sendOnce`

**Decisión.** Los emails los envía el servidor de la app con Resend, no un webhook de la base de datos. Antes de enviar se marca la fecha de envío en la base de datos con una única operación condicional (`claim`), y si Resend falla se quita la marca (`release`) para reintentar. `EMAIL_TEST_TO` desvía todos los emails a una dirección mientras no haya dominio verificado.

**Por qué.** El webhook y la página de éxito pueden llegar a la vez: solo uno debe enviar la confirmación. Un webhook de base de datos solo puede apuntar a una URL, lo que no encaja con varios entornos sobre la misma base de datos. Y la bienvenida debe salir cuando el alumno ha confirmado su email, no al crear la fila.

### 5.5 Salir de Lovable: ramas, Pull Requests, migraciones y tests

**Decisión.** El proyecto se generó con Lovable, que subía cambios directamente a `main`. Desde noviembre de 2026 se desarrolla en este repositorio con ramas, Pull Requests, Previews de Vercel y staging, y se desconectó la integración de Lovable con GitHub. El esquema completo se bajó a `supabase/migrations`.

**Por qué.** Con pagos y datos de alumnos reales, cada cambio tiene que poder revisarse y probarse antes de llegar a producción, y deshacerse si falla (Vercel → Deployments → Promote para volver al despliegue anterior). Las migraciones permiten recrear la base de datos y saber cuándo y por qué cambió. Las tres mejoras hechas así están en [mejoras-claude-code.md](mejoras-claude-code.md).
