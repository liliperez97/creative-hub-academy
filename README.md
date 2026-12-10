# Academia Creativa

Plataforma de cursos online de diseño, branding, ilustración y motion graphics, impulsada por Laura Martínez.

Los visitantes exploran el catálogo y compran cursos. Los alumnos siguen las lecciones a su ritmo y descargan su certificado. Laura y su equipo gestionan cursos, alumnos, ventas e incidencias desde un panel de administración.

> **Documentación completa:** [docs/README.md](docs/README.md) es el índice principal, con la [documentación técnica](docs/tecnica.md), la [guía de uso para Laura y Sara](docs/guia-de-uso.md) y el [documento de entrega al cliente](docs/entrega-al-cliente.md).

---

## Índice

1. [Qué hace la aplicación](#qué-hace-la-aplicación)
2. [Tecnologías](#tecnologías)
3. [Cómo está organizado el código](#cómo-está-organizado-el-código)
4. [Arrancar el proyecto en local desde cero](#arrancar-el-proyecto-en-local-desde-cero)
5. [Base de datos](#base-de-datos)
6. [Tests y calidad](#tests-y-calidad)
7. [Entornos y despliegue](#entornos-y-despliegue)
8. [Flujo de trabajo con ramas](#flujo-de-trabajo-con-ramas)
9. [Problemas habituales](#problemas-habituales)

---

## Qué hace la aplicación

Hay tres tipos de usuario:

| Perfil                     | Qué puede hacer                                                                                                                                                                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Visitante** (sin cuenta) | Ver la portada y el catálogo, filtrar por disciplina, ver la página de cada curso con su temario y precio, y crear una cuenta.                                                                                                                         |
| **Alumno**                 | Todo lo anterior, más: acceder a los cursos que tiene, ver las lecciones (vídeo, texto y descargables), marcar lecciones como completadas, tomar notas, ver su progreso, descargar el certificado al terminar un curso y abrir incidencias de soporte. |
| **Administración**         | Crear y editar cursos y su temario, subir materiales, ver el listado de alumnos con su progreso, dar o quitar accesos, ver las ventas y responder y resolver incidencias.                                                                              |

El acceso a un curso se concede cuando la compra está pagada o cuando administración da acceso manualmente. Esas reglas viven en la base de datos (políticas de seguridad de Supabase), no solo en la interfaz.

**Portada.** El catálogo se muestra en cuadrícula y cada tarjeta lleva a la página del curso, a la que viajan su portada y su título con una transición. Al pasar el ratón por una tarjeta se reproduce un vídeo corto del objeto de la portada girando. Al hacer scroll se animan los titulares, los contadores y los pasos, las portadas se alejan hasta su tamaño y los testimonios se abren a todo el ancho. Si el sistema tiene activado «reducir movimiento», las animaciones se desactivan.

**Pagos.** El alumno compra con Stripe Checkout (de momento en modo test) y tiene acceso al momento. El webhook de Stripe registra la compra; si tarda, la página de éxito la activa igualmente. Una compra nunca se registra dos veces.

**Códigos de descuento.** La página de pago de Stripe tiene el campo «Añadir código promocional». Los códigos se crean en el panel de Stripe, en **Catálogo de productos → Cupones**: primero el cupón (por ejemplo, 20 % o 10 €) y dentro de él uno o varios códigos (por ejemplo, `BLACKFRIDAY20`). Stripe controla las fechas, los límites de uso y los primeros pedidos. Cada compra guarda el código usado y lo descontado; se ven en **Administración → Ventas** y en el email de confirmación. Un código del 100 % también da acceso. Los códigos de modo test solo funcionan con las claves de test.

**Emails.** Con Resend se envían tres emails:

- **Bienvenida**: al entrar por primera vez con la cuenta confirmada.
- **Confirmación de compra**: el asunto lleva el nombre del curso y el email enlaza al curso.
- **Recordatorio de actividad**: para quien lleva más de 14 días sin entrar al curso ni completar lecciones. Se envía a mano desde **Administración → Emails**, donde también se ven las plantillas.

Cada email se envía una sola vez: la base de datos guarda la fecha de envío.

## Tecnologías

| Parte                           | Tecnología                                                                                                                                           |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Interfaz                        | [React 19](https://react.dev), [Tailwind CSS 4](https://tailwindcss.com), componentes [shadcn/ui](https://ui.shadcn.com) (Radix)                     |
| Animaciones                     | [Motion](https://motion.dev) (animaciones al hacer scroll) y View Transitions del navegador                                                          |
| Framework                       | [TanStack Start](https://tanstack.com/start) (rutas, renderizado en servidor y funciones de servidor) y [TanStack Query](https://tanstack.com/query) |
| Build                           | [Vite 8](https://vite.dev) y [Nitro](https://nitro.build) (empaqueta el servidor para Vercel)                                                        |
| Base de datos, login y archivos | [Supabase](https://supabase.com) (Postgres, Auth y Storage)                                                                                          |
| Validación                      | [Zod 4](https://zod.dev)                                                                                                                             |
| Pagos                           | [Stripe Checkout](https://stripe.com/docs/payments/checkout)                                                                                         |
| Emails                          | [Resend](https://resend.com), con plantillas escritas en React                                                                                       |
| Tests                           | [Vitest](https://vitest.dev) y Testing Library                                                                                                       |
| Hosting                         | [Vercel](https://vercel.com)                                                                                                                         |

El proyecto se generó inicialmente con Lovable. Desde noviembre de 2026 se desarrolla directamente en este repositorio, con el flujo de ramas descrito más abajo.

**Sobre el historial de commits.** Los commits del 16 de octubre al 17 de noviembre de 2026 los creó Lovable automáticamente (autores `gpt-engineer-app[bot]` y `Lovable`, con mensajes como «Changes»). No se han reescrito para no alterar el historial publicado. Desde el 17 de noviembre, cada commit explica qué cambia y todo entra en `main` mediante Pull Request.

## Cómo está organizado el código

```
src/
├── routes/                  Páginas. Cada archivo es una URL (rutas por archivo de TanStack).
│   ├── index.tsx            /              Portada y catálogo
│   ├── cursos.$slug.tsx     /cursos/:slug  Página pública de un curso
│   ├── login.tsx            /login         Acceso y registro
│   ├── reset-password.tsx   Recuperar contraseña
│   ├── demo.$role.tsx       Vista de demostración con datos ficticios
│   └── _authenticated/      Páginas que exigen sesión iniciada
│       ├── mi-cuenta.*      Panel del alumno y reproductor de cursos
│       └── admin.*          Panel de administración (cursos, alumnos, ventas)
├── components/              Componentes de la interfaz
│   ├── site.tsx             Cabecera, pie y piezas comunes
│   ├── course-catalog.tsx   Cuadrícula de cursos de la portada
│   ├── motion-kit.tsx       Animaciones de la portada al hacer scroll
│   ├── support-panel.tsx    Incidencias de soporte (alumno y admin)
│   └── ui/                  Componentes base de shadcn/ui
├── lib/                     Lógica de la aplicación
│   ├── *.functions.ts       Funciones que se ejecutan en el servidor (catálogo, soporte)
│   ├── auth*.ts(x)          Sesión y roles
│   ├── data.ts              Tipos y datos de presentación de los cursos
│   ├── payments*.ts         Stripe: compra, webhook y códigos de descuento
│   ├── emails/              Plantillas y envío de emails con Resend
│   └── ...                  Reglas de progreso, soporte, certificados, etc.
├── assets/cover-videos/     Vídeos de las portadas al pasar el ratón (uno por curso)
├── integrations/supabase/   Clientes de Supabase y tipos generados de la base de datos
└── test/                    Tests

supabase/migrations/         Historial completo del esquema de la base de datos
```

## Arrancar el proyecto en local desde cero

### 1. Requisitos

- **Node.js 22.15 o superior** (recomendado: 24). Compruébalo con `node -v`.
- **Git**.
- Acceso al proyecto de Supabase de la academia (ver [Entornos](#entornos-y-despliegue)).

### 2. Clonar e instalar

```bash
git clone https://github.com/liliperez97/creative-hub-academy.git
cd creative-hub-academy
npm install
```

> El lockfile oficial es `bun.lock`, que es el que usa Vercel. Si tienes [Bun](https://bun.sh) instalado, `bun install` también funciona.

### 3. Variables de entorno

```bash
cp .env.example .env
```

Rellena `.env` con los datos del proyecto de Supabase: **Project Settings → API**. El archivo [.env.example](.env.example) explica cada variable. Nunca subas `.env` a git; ya está en `.gitignore`.

### 4. Arrancar

```bash
npm run dev:local
```

Abre http://localhost:8080.

`dev:local` hace dos cosas más que `npm run dev`:

- carga `.env` también en el código de servidor;
- usa los certificados del sistema operativo, necesario detrás de un proxy corporativo (ver [Problemas habituales](#problemas-habituales)).

### 5. Darte permisos de administración

Crea una cuenta desde `/login`. Todas las cuentas nuevas son de alumno. Para hacerte administradora, ejecuta esto en Supabase → **SQL Editor**:

```sql
select public.set_user_role('tu@email.com', 'admin');
```

## Base de datos

Todo el esquema (tablas, permisos, funciones y datos iniciales del catálogo) está en [`supabase/migrations`](supabase/migrations), en orden cronológico. Es la fuente de verdad: cualquier cambio en la base de datos se hace con una migración nueva, nunca a mano desde el panel de Supabase.

**Crear la base de datos en un proyecto de Supabase nuevo** (por ejemplo, para separar staging en el futuro), con la [CLI de Supabase](https://supabase.com/docs/guides/local-development/cli/getting-started):

```bash
npx supabase login
npx supabase link --project-ref <id-del-proyecto>
npx supabase db push
```

Tablas principales:

| Tabla                                    | Qué guarda                                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `profiles`                               | Datos de cada usuario (nombre, email, bio). Se crea sola al registrarse.                       |
| `user_roles`                             | Rol de cada usuario: `alumno` o `admin`.                                                       |
| `courses`, `course_sections`, `lessons`  | Catálogo: cursos, módulos y lecciones.                                                         |
| `lesson_materials`                       | Contenido privado de cada lección (texto, vídeo o descargable). Solo lo ve quien tiene acceso. |
| `enrollments`                            | Compras y accesos: quién tiene qué curso y en qué estado está el pago.                         |
| `lesson_progress`, `lesson_notes`        | Progreso y notas de cada alumno.                                                               |
| `support_submissions`, `support_replies` | Incidencias de soporte y sus respuestas.                                                       |

Los archivos de las lecciones están en Supabase Storage, en el bucket privado `course-materials`.

## Tests y calidad

```bash
npm test              # Tests (Vitest)
npx tsc --noEmit      # Comprobación de tipos
npm run lint          # ESLint
npm run format        # Formatea el código con Prettier
npm run build         # Build de producción
```

Antes de abrir un Pull Request, los tests, los tipos y el lint tienen que pasar.

## Entornos y despliegue

| Entorno              | URL                                                                           | Se despliega desde                           | Para qué                                                   |
| -------------------- | ----------------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------- |
| **Local**            | `http://localhost:8080`                                                       | Tu ordenador                                 | Desarrollar                                                |
| **Previews de rama** | Una por rama: `creative-hub-academy-git-<rama>-lili-perez-builder.vercel.app` | Cualquier rama `feature/`, `fix/` o `chore/` | Ver cada cambio por separado                               |
| **Staging**          | https://creative-hub-academy-git-staging-lili-perez-builder.vercel.app        | La rama `staging`                            | Probar el conjunto, con pagos y webhook, antes de publicar |
| **Producción**       | https://creative-hub-academy.vercel.app                                       | La rama `main`                               | La web real, la que usan Laura y los alumnos               |

Todos los entornos usan **el mismo proyecto de Supabase**, para simplificar. Lo que separa staging de producción es el código y la configuración, no los datos.

### Staging

Staging es la rama `staging`, con una URL fija. Usa las variables de entorno de _Preview_ de Vercel, que son distintas de las de producción:

| Variable                | Staging (Preview)                                            | Producción                                                                                                                          |
| ----------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `STRIPE_WEBHOOK_SECRET` | El del webhook de Stripe que apunta a la URL de staging      | El del webhook de producción                                                                                                        |
| `EMAIL_TEST_TO`         | El email de la cuenta de Resend: todos los emails llegan ahí | También el email de la cuenta de Resend mientras no haya dominio propio. Cuando lo haya, se vacía y cada email va a su destinatario |
| Claves de Stripe        | Modo test                                                    | Modo test (de momento)                                                                                                              |

Para llevar cambios a staging:

```bash
git switch staging
git pull
git merge main            # o la rama que quieras probar
git push
```

> **Cuidado:** lo que hagas en local o en una Preview (registrar cuentas, comprar, borrar, dar accesos) cambia los datos reales. Prueba con cuentas de prueba propias y nunca borres ni edites datos de alumnos reales para probar algo. Las migraciones nuevas se aplican sobre la base de datos real: revísalas bien antes.

Vercel despliega solo: al subir una rama crea una Preview, y al hacer merge a `main` actualiza producción. La configuración del build está en [`vercel.json`](vercel.json).

Las variables de entorno se configuran en Vercel → **Settings → Environment Variables**, marcando _Production_ y _Preview_. Las de Supabase tienen el mismo valor en los dos. Las secretas (como `SUPABASE_SERVICE_ROLE_KEY`) se marcan como _Sensitive_ y solo se usan en el servidor.

Dos variables cambian según el entorno:

- **`STRIPE_WEBHOOK_SECRET`**: cada entorno tiene su propio webhook en Stripe (Developers → Webhooks), con su propio secreto.
  - **Producción**: `https://creative-hub-academy.vercel.app/api/stripe/webhook`.
  - **Staging**: `https://creative-hub-academy-git-staging-lili-perez-builder.vercel.app/api/stripe/webhook`. Si las Previews están protegidas con login, se añade `?x-vercel-protection-bypass=<código>` al final. El código está en Vercel → Settings → Deployment Protection → Protection Bypass for Automation.
- **`RESEND_API_KEY`**: la misma en Production y Preview. Sin dominio propio, Resend solo entrega al email de la cuenta de Resend. Para escribir a los alumnos hay que verificar un dominio en Resend y poner el remitente en `EMAIL_FROM`. Mientras tanto, `EMAIL_TEST_TO` (opcional) desvía todos los emails a una sola dirección, que debe ser la de la cuenta de Resend; el asunto indica a quién iban. Se deja vacía cuando haya dominio.

## Flujo de trabajo con ramas

**Ningún cambio va directamente a `main`.** `main` es siempre lo que está en producción.

1. **Crea una rama** desde `main` actualizado:
   ```bash
   git switch main
   git pull
   git switch -c feature/nombre-corto
   ```
   Prefijos: `feature/` para funcionalidades nuevas, `fix/` para errores y `chore/` para mantenimiento.
2. **Desarrolla y prueba en local.** Haz commits pequeños con mensajes que expliquen qué cambia.
3. **Sube la rama y abre un Pull Request** hacia `main`:
   ```bash
   git push -u origin feature/nombre-corto
   ```
   Vercel crea una URL de Preview para esa rama.
4. **Prueba en la Preview de la rama** y, si el cambio toca pagos o emails, en **staging** (haz merge de la rama en `staging`): el flujo completo, en ordenador y en móvil.
5. **Haz merge a `main`** cuando todo funcione. Vercel despliega a producción automáticamente.
6. **Borra la rama** después del merge.

Si se rompe algo en producción, se arregla igual: rama `fix/…`, Pull Request, Preview y merge. Para volver atrás rápido, Vercel permite reactivar el despliegue anterior desde **Deployments → Promote**.

## Problemas habituales

**"Catálogo no disponible" al arrancar en local**
El servidor no encuentra las variables de Supabase. Comprueba que `.env` existe y está completo, y que arrancas con `npm run dev:local` (no con `npm run dev`).

**Error `self-signed certificate in certificate chain`**
Tu red pasa por un proxy que inspecciona las conexiones seguras (habitual en redes de empresa). `npm run dev:local` ya lo resuelve usando los certificados del sistema. Para otros comandos de Node, añade `NODE_OPTIONS=--use-system-ca` delante.

**El puerto 8080 está ocupado**
Vite usará el siguiente libre (8081, 8082…). Mira la URL que aparece en la terminal.
