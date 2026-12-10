# Plan de trabajo — Academia Creativa

Plan para las cuatro partes de la siguiente fase (entorno profesional, pagos con Stripe, emails con Resend y mejoras con Claude Code) y para las tres mejoras de producto que vinieron después (Parte 5).

## Punto de partida

Lo que hay hoy en el proyecto y que condiciona el plan:

- **El botón "Comprar ahora" ya existe**, pero no hace nada. La página dice "Las compras todavía no están disponibles".
- **La tabla `enrollments` ya tiene `payment_status`**, y el acceso ya depende de que valga `paid` (o de un acceso manual). Le falta guardar el identificador del pago de Stripe y una forma de evitar que una compra se apunte dos veces.
- **No se guarda cuándo entra un alumno a un curso.** Solo se guarda cuándo completa una lección (`lesson_progress.completed_at`). Para el recordatorio de las dos semanas hay que empezar a guardarlo.
- **El repositorio no tiene el esquema completo de la base de datos.** Las tablas principales se crearon directamente en Supabase y no hay migraciones para ellas.
- **El README actual es el de Lovable**, con una frase pegada por error.
- **La configuración de Lovable prepara la app para Cloudflare**, no para Vercel. Hay que comprobarlo pronto.
- **Lovable sube sus cambios directamente a `main`.** Eso choca con la regla de "nada va directo a `main`".

---

## Parte 1 — Entorno profesional

_Va primero: todo lo demás se apoya en esto._ Rama: `chore/entorno`.

### 1.1 Preparar el repositorio

- [x] Crear `.env.example` con los nombres de las variables, sin valores, y sacar `.env` de git. Hoy `.env` está subido; solo tiene la clave pública, pero no es buena práctica.
- [x] Bajar el esquema real de Supabase a `supabase/migrations`, para que cualquiera pueda recrear la base de datos desde cero.
- [x] Añadir un script `dev:local` en `package.json` para no tener que recordar el comando largo de arranque (`node --use-system-ca --env-file=.env …`).

### 1.2 README escrito para alguien que no conoce el proyecto

- [x] Qué es Academia Creativa, para quién es y qué puede hacer cada perfil (visitante, alumno, administración).
- [x] Tecnologías usadas y cómo se organiza el código.
- [x] Cómo arrancarlo en local desde cero: requisitos, variables de entorno, base de datos, Stripe y el proxy de empresa.
- [x] Cómo ejecutar los tests y cómo desplegar.
- [x] El flujo de trabajo con ramas (ver 1.4).

### 1.3 Despliegue en Vercel

- [x] Comprobar primero que la app compila para Vercel (`NITRO_PRESET=vercel`). Es el mayor riesgo técnico de esta parte.
- [x] Conectar el repositorio a Vercel:
  - Rama `main` → **Producción**: la URL que le darías a Laura.
  - Cualquier otra rama → **Preview**: una URL propia por rama, que hace de staging.
- [x] Configurar las variables de entorno en Vercel, para Production y Preview (mismo Supabase en los dos). Las secretas (Supabase `service_role`, Stripe y Resend) solo van en el servidor.
- [x] Añadir las URLs de Vercel a las URLs permitidas para el inicio de sesión en Supabase.

### 1.4 Flujo de ramas

- [x] Flujo: rama `feature/…` o `fix/…` → Pull Request → revisar la Preview de Vercel → merge a `main` → producción.
- [x] Proteger `main`: **solo con la regla, sin bloqueo técnico.** En repositorios privados, el bloqueo de GitHub necesita GitHub Pro. La regla está escrita en el README y en `AGENTS.md`. Si más adelante se contrata Pro: Settings → Rules → Rulesets, exigiendo Pull Request y bloqueando force push y borrado.
- [x] Documentarlo en el README.

---

## Parte 2 — Pagos con Stripe (modo test)

Rama: `feature/stripe-checkout`.

### 2.1 Base de datos

- [x] Añadir a `enrollments`: `stripe_session_id` (único), `amount_paid` y `confirmation_email_sent_at`. Migración `20261118200335_stripe_checkout.sql`, aplicada en Supabase.
- [x] Restricción única de usuario + curso: ya existía desde `academy_core`.

### 2.2 Iniciar la compra

- [x] Al pulsar "Comprar", una función del servidor crea la sesión de pago de Stripe Checkout y abre la página de pago.
- [x] El precio se lee de la base de datos, nunca de lo que envía el navegador.
- [x] La sesión lleva el usuario y el curso.
- [x] Si el alumno no ha iniciado sesión, va primero al login y después vuelve al curso.
- [x] Si ya tiene el curso, no se le cobra de nuevo: va directamente al curso.

### 2.3 El momento delicado: del pago confirmado al acceso activado

- [x] **La fuente de verdad es el webhook de Stripe.** Es una ruta `/api/stripe/webhook` que comprueba la firma de Stripe y, con el evento `checkout.session.completed`, registra la compra.
- [x] **Una única función `fulfillOrder` que puede ejecutarse varias veces sin efectos duplicados.** Stripe reenvía los webhooks si algo falla. Gracias al identificador único de la sesión de pago, procesar el mismo pago dos veces no crea dos compras ni manda dos emails.
- [x] **Respaldo en la página de éxito.** Si el alumno vuelve de Stripe antes de que llegue el webhook, la página consulta el pago directamente a Stripe y llama a la misma `fulfillOrder`. Mientras tanto muestra "Activando tu acceso…" hasta que el curso está disponible. Así el acceso es inmediato aunque el webhook tarde o falle.

### 2.4 Pago fallido

- [x] Si la tarjeta es rechazada, Stripe Checkout muestra el error y deja reintentar.
- [x] Si el alumno cancela, vuelve al curso con un mensaje claro y el botón "Comprar" disponible otra vez.
- [x] Las sesiones de pago caducadas o fallidas no dan acceso.

### 2.5 Pruebas

- [x] Tests de `fulfillOrder`: pago correcto, el mismo webhook repetido y firma no válida (`src/test/payments.test.ts`).
- [x] Pago correcto con `4242 4242 4242 4242` en la Preview: acceso inmediato desde la página de éxito y, con el webhook configurado, entrega con respuesta 200 y una sola compra en la base de datos.
- [x] Webhook de la Preview: atraviesa la protección de Vercel con el código «Protection Bypass for Automation» en la URL. `STRIPE_WEBHOOK_SECRET` está solo en Preview.
- [x] Al pasar a producción: crear otro webhook en Stripe con la URL de producción (sin código de paso) y guardar su `whsec_…` como `STRIPE_WEBHOOK_SECRET` solo en Production.
- [ ] Pago rechazado con `4000 0000 0000 0002`: Stripe muestra el error y deja reintentar.
- [ ] En local, recibir los webhooks con Stripe CLI. Opcional: ya se ha probado en la Preview. Ojo con el proxy de la empresa, que puede bloquear esas conexiones.

---

## Parte 3 — Emails con Resend

Rama: `feature/emails`. La confirmación de compra depende de la Parte 2.

### 3.1 Base común

- [x] Un módulo de emails con la identidad de Academia Creativa: colores, tipografías, logo, tono y firma de Laura (`src/lib/emails/`).
- [x] Plantillas escritas en React y convertidas a HTML con `react-dom/server`, sin añadir React Email: no hacía falta otra dependencia. Se ven y se prueban en **Administración → Emails**, con el botón «Enviarme una prueba».
- [x] Envío con la API de Resend. Cada envío se marca en la base de datos antes de salir, y la marca se quita si Resend falla (`sendOnce`). Así nunca sale dos veces y se puede reintentar.
- [x] Migración `20261203172845_emails.sql`.

### 3.2 Bienvenida

- [x] Se envía cuando el alumno entra por primera vez con la cuenta ya confirmada, no al crear el perfil. Un webhook de base de datos solo podría apuntar a una URL, y con una única base de datos para todos los entornos eso no encaja. Además, saldría antes de que el alumno confirme su email.
- [x] Se guarda la fecha en `profiles.welcome_email_sent_at` para que nunca se envíe dos veces. Las cuentas que ya existían se marcan como enviadas en la migración.
- [x] Incluye el nombre del alumno y el tono de la academia, con la firma de Laura.

### 3.3 Confirmación de compra

- [x] La envían el webhook de Stripe y la página de éxito, después de `fulfillOrder`. Si el email falla, la compra ya está registrada y el webhook responde 200.
- [x] Asunto con el nombre del curso: «Ya tienes acceso a _{nombre del curso}_».
- [x] Incluye un enlace directo al curso.
- [x] Gracias a `confirmation_email_sent_at`, solo se envía una vez. Las compras anteriores se marcan como enviadas en la migración.

### 3.4 Recordatorio de actividad

- [x] Añadir `enrollments.last_accessed_at`. Se actualiza cada vez que el alumno abre el curso, con la función `touch_course`, porque el alumno no puede escribir en `enrollments`.
- [x] Criterio: compras con acceso cuya última actividad tiene más de 14 días. La última actividad es la fecha más reciente entre el último acceso, la última lección completada y la fecha de compra.
- [x] La detección es una función pura en TypeScript (`findInactiveEnrollments`), en lugar de la función SQL prevista, para poder probarla. Tests de los casos límite: 13, 14 y 15 días, nunca ha entrado, acceso revocado, curso completado, acceso manual y recordatorio ya enviado (`src/test/emails.test.ts`).
- [x] **Administración → Emails**: lista de alumnos inactivos, envío a mano (uno a uno o a todos los pendientes) y fecha del último recordatorio (`enrollments.reminder_sent_at`). El envío automático con Vercel Cron queda como siguiente paso.

### 3.5 Pruebas

- [x] Migración aplicada en Supabase.
- [x] En la Preview: el email de prueba llega a Gmail. La clave de Resend tenía comillas en `.env` y en Vercel; ya está corregida.
- [x] Confirmación de compra: llegó con la compra de prueba del 4 de diciembre, con el código de descuento incluido.
- [ ] Bienvenida con una cuenta de alumno nueva.

---

## Parte 4 — Tres mejoras con Claude Code

Documentadas en [docs/mejoras-claude-code.md](docs/mejoras-claude-code.md):

1. **Emails con Resend.** Resend no estaba instalado y Administración no tenía acceso a los emails. Ahora hay tres emails con la identidad de la academia y la página Administración → Emails.
2. **Códigos de descuento.** Manejar Stripe desde Lovable era complicado: webhook firmado, descuentos que hay que pedir expresamente a la API y el caso del código del 100 %.
3. **Animaciones y scroll en la portada.** Iteradas en una rama con su Preview, descartando lo que no convencía sin tocar producción.

Las tres primeras mejoras técnicas (arrancar en local, vulnerabilidades y limpieza del código) quedan resumidas al final del documento.

- [x] Documentar cada mejora en `docs/mejoras-claude-code.md` con:
  - qué problema había;
  - por qué usar Claude Code y no Lovable;
  - el prompt exacto;
  - el resultado.

---

## Parte 5 — Tres mejoras de producto

Hechas después de las cuatro partes, cada una en su rama y con su Pull Request.

### 5.1 Página de Emails

- [x] **Administración → Emails**: vista previa de las tres plantillas, botón «Enviarme una prueba» y lista de alumnos inactivos con envío del recordatorio (ver 3.4).

### 5.2 Códigos de descuento (PR #6)

- [x] Campo «Añadir código promocional» en Stripe Checkout (`allow_promotion_codes`). Los cupones y códigos se crean en el panel de Stripe.
- [x] Cada compra guarda el código y lo descontado (`discount_code`, `discount_amount`). Migración `20261204141832_discount_codes.sql`, aplicada en Supabase.
- [x] **Administración → Ventas** cuenta lo cobrado de verdad y muestra la tabla «Códigos de descuento». El email de confirmación incluye la línea del descuento.
- [x] Un código del 100 % también da acceso (`no_payment_required`).
- [x] Probado en la Preview con `ACADEMIACREATIVA20`.

### 5.3 Portada con efecto wow (PR #7)

Rama `feature/paneles`. Se probaron y descartaron los paneles verticales, el carrusel, la galería de láminas, la inclinación de las tarjetas y el bote de las portadas.

- [x] Catálogo en cuadrícula. Cada tarjeta lleva directamente a la página del curso, y la portada y el título viajan hasta su sitio (View Transitions).
- [x] Animaciones al hacer scroll con la librería `motion` (`src/components/motion-kit.tsx`):
  - titulares que entran línea a línea;
  - contadores;
  - franja de disciplinas;
  - pasos que se apilan;
  - cierre con la palabra «creativa.».
- [x] Zoom al hacer scroll: las portadas y la foto de Laura se alejan hasta su tamaño, y los testimonios se abren a todo el ancho.
- [x] Portadas nuevas de Lovable (bodegones con pedestal) y, al pasar el ratón, el vídeo del objeto girando (`src/assets/cover-videos/<slug>.mp4`). La cámara de Dirección de arte además hace un flash.
- [x] Todo respeta «reducir movimiento» del sistema.
- [ ] Portadas y vídeos de Naming y Collage en el nuevo estilo: siguen con la portada antigua.

---

## Parte 6 — Entrega a Laura

Rama: `docs/entrega`. Índice en [docs/README.md](docs/README.md).

- [x] Documentación técnica (`docs/tecnica.md`): arquitectura, diagrama del modelo de datos, variables de entorno, arranque en local y cinco decisiones técnicas.
- [x] Guía de uso no técnica para Laura y Sara (`docs/guia-de-uso.md`).
- [x] Documento de entrega al cliente (`docs/entrega-al-cliente.md`): accesos, alcance y fase 2, pasos antes de cobrar y plan de mantenimiento.
- [ ] Dar a Laura acceso a GitHub, Vercel, Supabase, Stripe y Resend, y crear las cuentas de administración de Laura y Sara.

---

## Orden de trabajo

1. **Parte 1**, en la rama `chore/entorno`. A partir de aquí, todo pasa por Pull Request.
2. **Parte 2**, en `feature/stripe-checkout`, probada en la Preview de Vercel.
3. **Parte 3**, en `feature/emails`.
4. **Parte 4**: se documenta al final, cuando ya se ha visto todo el proceso.

---

## Decisiones tomadas

1. **Cuentas: las crea Liliana.** Las claves se configuran como variables de entorno, nunca se pegan en el chat.
   - [x] Vercel, conectada a GitHub.
   - [x] Stripe, en modo test.
   - [x] Resend.
2. **Emails sin dominio propio, de momento.** Se envían desde la dirección de pruebas de Resend (`onboarding@resend.dev`), que solo puede enviar al email de la cuenta de Resend. Todas las pruebas se hacen con ese email. Cuando haya dominio, basta con verificarlo en Resend y cambiar el remitente en una variable de entorno.
3. **Se deja de usar Lovable.** A partir de ahora todo el desarrollo pasa por ramas y Pull Requests.
   - [x] Desconectar la integración de Lovable con GitHub, para que no pueda volver a subir cambios a `main`.
   - [x] Quitar del repositorio las notas de sincronización con Lovable (`AGENTS.md`, README).
4. **Una única base de datos para todos los entornos, para simplificar.** Local, Preview de Vercel y producción usan el proyecto de Supabase actual.
   - Consecuencia: las cuentas, compras y emails de prueba quedan en los datos reales. Se prueba con cuentas de prueba propias, sin tocar alumnos reales.
   - Las migraciones nuevas se aplican directamente sobre la base de datos real, así que se revisan con cuidado antes.
   - Mientras Stripe esté en modo test, una compra de prueba da acceso real al curso en esa cuenta. Antes de pasar a cobros reales, conviene revisar y limpiar esas compras de prueba.
   - Si más adelante hace falta separar staging, las migraciones de `supabase/migrations` permiten crear una segunda base de datos desde cero.
