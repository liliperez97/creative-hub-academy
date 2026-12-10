# Entrega del proyecto a Academia Creativa

**Cliente:** Laura Martínez, Academia Creativa
**Fecha de entrega:** diciembre de 2026
**Estado:** en producción, con pagos en **modo test** (todavía no se cobra dinero real)

Este documento recoge qué se entrega, cómo acceder a todo, qué queda para una segunda fase y qué hay que revisar periódicamente para que la plataforma siga funcionando.

**Contenido**

1. [Lista de accesos](#1-lista-de-accesos)
2. [Alcance: qué está incluido y qué no](#2-alcance-qué-está-incluido-y-qué-no)
3. [Antes de cobrar de verdad](#3-antes-de-cobrar-de-verdad)
4. [Plan de mantenimiento](#4-plan-de-mantenimiento)
5. [Documentación relacionada](#5-documentación-relacionada)

---

## 1. Lista de accesos

### Direcciones de la plataforma

| Qué                     | URL                                                                    |
| ----------------------- | ---------------------------------------------------------------------- |
| Web (producción)        | https://creative-hub-academy.vercel.app                                |
| Panel de administración | https://creative-hub-academy.vercel.app/admin                          |
| Staging (pruebas)       | https://creative-hub-academy-git-staging-lili-perez-builder.vercel.app |
| Repositorio de código   | https://github.com/liliperez97/creative-hub-academy (privado)          |

### Servicios y credenciales

**Este documento no contiene contraseñas ni claves**, a propósito: un repositorio no es un sitio seguro para guardarlas. Las credenciales se entregan por separado, en un gestor de contraseñas compartido (1Password, Bitwarden o similar), en una bóveda «Academia Creativa». Las claves técnicas (API keys) no hace falta copiarlas en ningún otro sitio: ya están guardadas en Vercel y se pueden regenerar desde cada servicio.

| Servicio     | Para qué                                     | Cuenta / proyecto                                                 | Dónde están las claves           | Titular hoy | Acción en la entrega                                                                                                                                                    |
| ------------ | -------------------------------------------- | ----------------------------------------------------------------- | -------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **GitHub**   | Código y su historial                        | Repositorio `liliperez97/creative-hub-academy`                    | —                                | Liliana     | Invitar a Laura como colaboradora con rol _Admin_, o transferir el repositorio a una cuenta de la academia                                                              |
| **Vercel**   | Alojamiento de la web y despliegues          | Equipo `lili-perez-builder`, proyecto `creative-hub-academy`      | Settings → Environment Variables | Liliana     | Invitar a Laura al equipo o transferir el proyecto a un equipo de la academia                                                                                           |
| **Supabase** | Base de datos, cuentas de usuario y archivos | Organización «Vibe Code Builder», proyecto `wlrulrmxmrspwcnuvziz` | Project Settings → API Keys      | Liliana     | Invitar a Laura a la organización como _Owner_                                                                                                                          |
| **Stripe**   | Pagos y códigos de descuento                 | Cuenta de Stripe de la academia (modo test)                       | Developers → API keys y Webhooks | Liliana     | Dar acceso a Laura como _Administrator_. Para cobrar de verdad, Laura activa la cuenta con sus datos fiscales y bancarios (ver [punto 3](#3-antes-de-cobrar-de-verdad)) |
| **Resend**   | Envío de emails                              | Cuenta de Resend                                                  | API Keys                         | Liliana     | Invitar a Laura al equipo                                                                                                                                               |
| **Dominio**  | Dirección propia de la web                   | Todavía no hay                                                    | —                                | —           | Laura lo compra a su nombre (ver [punto 3](#3-antes-de-cobrar-de-verdad))                                                                                               |

**Cuentas de la plataforma:**

| Cuenta                         | Rol              | Notas                                                                                                                                |
| ------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Laura                          | Administración   | Se crea con su email y se le da el rol con `set_user_role` (ver [documentación técnica](tecnica.md#4-arrancar-el-proyecto-en-local)) |
| Sara                           | Administración   | Igual que Laura, con su propio email                                                                                                 |
| `alumno@academiacreativa.test` | Alumno de prueba | Para probar compras en staging. Se puede borrar al pasar a cobros reales                                                             |

**Recomendación:** que todos los servicios queden **a nombre de la academia** (con un email tipo `hola@` de la academia) y no de una persona. Si alguien deja el proyecto, la academia no pierde el acceso. Después de transferir las cuentas, conviene **regenerar las claves secretas** (Supabase `service_role`, Stripe, Resend) y actualizarlas en Vercel.

---

## 2. Alcance: qué está incluido y qué no

### Incluido en esta entrega

**Web pública**

- Portada con catálogo en cuadrícula, filtros por disciplina, animaciones al hacer scroll y vídeos en las portadas al pasar el ratón.
- Página de cada curso con temario, profesor y precio.
- Registro e inicio de sesión con email y contraseña, con confirmación por email.

**Alumnos**

- Compra con Stripe Checkout y acceso inmediato, también con códigos de descuento (incluidos los del 100 %).
- Reproductor del curso: vídeo, texto y descargables, lecciones completadas, notas y progreso.
- Certificado descargable al terminar un curso.
- Incidencias de soporte con conversación con el equipo.

**Administración**

- Cursos: crear, editar temario, subir materiales, publicar y pausar.
- Alumnado: búsqueda, ficha con progreso, accesos manuales e incidencias.
- Métricas y ventas: ingresos, transacciones, alumnos nuevos, ventas por curso y códigos de descuento.
- Emails: vista previa de las plantillas, envío de prueba y recordatorio a alumnos inactivos.

**Emails automáticos** (con Resend): bienvenida, confirmación de compra y recordatorio de actividad.

**Entorno profesional**

- Código en GitHub con flujo de ramas y Pull Requests.
- Producción, staging y una Preview por rama en Vercel.
- Esquema de la base de datos versionado en migraciones.
- Tests automáticos (pagos, emails, progreso, soporte, roles).
- Documentación técnica, guía de uso y este documento.

### No incluido: propuesta para la fase 2

| Mejora                                                                  | Por qué importa                                                                                                                     | Prioridad |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------- |
| **Activar cobros reales** (ver [punto 3](#3-antes-de-cobrar-de-verdad)) | Hoy los pagos son de prueba                                                                                                         | Alta      |
| **Dominio propio y emails a los alumnos**                               | Hoy los emails solo llegan al email de la cuenta de Resend                                                                          | Alta      |
| **«¿Has olvidado tu contraseña?»** en la web                            | Hoy el enlace de recuperación lo envía la persona técnica desde Supabase                                                            | Alta      |
| **Emails de registro con Resend** (SMTP propio en Supabase)             | El servidor de emails de Supabase por defecto tiene un límite muy bajo de envíos por hora                                           | Alta      |
| Subir la **portada del curso** desde el panel                           | Hoy un curso nuevo sale con portada genérica hasta que se añade en el código                                                        | Media     |
| **Recordatorio de actividad automático** (Vercel Cron)                  | Hoy se envía a mano desde Administración → Emails                                                                                   | Media     |
| **Facturas** automáticas en Stripe                                      | Obligatorias al cobrar de verdad; Stripe puede generarlas                                                                           | Media     |
| **Rol de soporte** separado para Sara                                   | Hoy Sara necesita una cuenta de administración completa                                                                             | Baja      |
| **Base de datos de staging separada**                                   | Hoy staging y producción comparten datos (ver [decisiones técnicas](tecnica.md#53-una-única-base-de-datos-para-todos-los-entornos)) | Baja      |
| Portadas y vídeos de **Naming** y **Collage** en el nuevo estilo        | Son los dos cursos que conservan la portada antigua                                                                                 | Baja      |
| Valoraciones de alumnos y lección de muestra gratis                     | Propuestas que se descartaron en esta fase                                                                                          | Baja      |

### Pruebas pendientes

- Pago rechazado con la tarjeta de prueba `4000 0000 0000 0002`.
- Email de bienvenida con una cuenta nueva.
- Volver a comprar un curso que se tuvo antes (para comprobar que llega la confirmación).

---

## 3. Antes de cobrar de verdad

Lista para el día en que la academia empiece a vender. Lo marcado con 👤 lo tiene que hacer Laura, porque son sus datos.

1. 👤 **Comprar el dominio** (por ejemplo, `academiacreativa.com`) a nombre de la academia y activar la renovación automática.
2. **Conectar el dominio a Vercel** (Settings → Domains) y añadirlo en Supabase → Authentication → URL Configuration.
3. **Verificar el dominio en Resend** (registros DNS que indica Resend) y poner `EMAIL_FROM`, por ejemplo `Laura · Academia Creativa <hola@academiacreativa.com>`.
4. **Vaciar `EMAIL_TEST_TO` en Production** en Vercel, para que cada email vaya a su destinatario. Staging puede mantenerla.
5. **Configurar Resend como SMTP de Supabase** (Authentication → Emails → SMTP Settings) para los emails de registro y contraseña.
6. 👤 **Activar la cuenta de Stripe** (datos de la empresa, cuenta bancaria, verificación de identidad).
7. **Crear el webhook de producción en modo live** en Stripe y poner en Vercel (solo Production) las claves `sk_live_…` y el nuevo `whsec_…`. Staging sigue con las de test.
8. **Revisar los precios** de los cursos en Administración y recrear los códigos de descuento en modo live (los de test no sirven).
9. **Limpiar las compras de prueba**: revocar los accesos de las cuentas de prueba para que no cuenten en las métricas.
10. **Hacer una compra real pequeña** y devolverla desde Stripe, para comprobar todo el circuito.

---

## 4. Plan de mantenimiento

### Cada semana

- **Incidencias de soporte** sin resolver (Administración → Alumnado).
- **Recordatorios de actividad** pendientes (Administración → Emails).

### Cada mes

| Qué revisar                     | Dónde                           | Qué buscar                                                                                                                                                                                                                                                                                                  |
| ------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Uso y costes de Supabase**    | Supabase → Organization → Usage | El proyecto está en el **plan gratuito**, con límites de tamaño de la base de datos, almacenamiento de archivos y tráfico. Los vídeos de las lecciones son lo que más ocupa. Al acercarse al 80 % de algún límite, pasar al plan Pro (de pago mensual; consultar el precio actual en supabase.com/pricing). |
| **Proyecto de Supabase activo** | Supabase → panel del proyecto   | En el plan gratuito, un proyecto sin actividad durante una semana se pausa y la web deja de funcionar. Con alumnos activos no pasa, pero conviene comprobarlo o pasar a Pro.                                                                                                                                |
| **Plan de Vercel**              | Vercel → Settings → Billing     | El plan gratuito (Hobby) es para uso no comercial. Con ventas reales, la academia necesita el plan Pro. Revisar también el uso (Usage).                                                                                                                                                                     |
| **Pagos y disputas**            | Stripe → Pagos                  | Pagos fallidos, reembolsos y disputas (contracargos), que tienen plazo para responder.                                                                                                                                                                                                                      |
| **Webhooks de Stripe**          | Stripe → Developers → Webhooks  | Que los envíos al webhook de producción respondan con éxito. Si fallan, las compras se siguen activando desde la página de éxito, pero hay que investigarlo.                                                                                                                                                |
| **Emails**                      | Resend → Emails y Usage         | Emails rebotados o marcados como spam, y uso frente al límite del plan gratuito.                                                                                                                                                                                                                            |
| **Errores de la web**           | Vercel → proyecto → Logs        | Errores repetidos en el servidor.                                                                                                                                                                                                                                                                           |

### Cada trimestre

- **Actualizaciones de seguridad.** En una rama `chore/actualizaciones`:
  ```bash
  npm audit
  npm outdated
  ```
  Actualizar las dependencias con vulnerabilidades y las versiones menores; pasar tests, tipos, lint y build; probar en la Preview y en staging (compra completa) y hacer merge. Las actualizaciones grandes (React, TanStack, Vite, Supabase, Stripe) se hacen una a una, leyendo sus notas de cambios.
- **Avisos de seguridad de Supabase**: Supabase → Advisors (Security y Performance).
- **Versión de la API de Stripe**: Stripe avisa por email cuando una versión va a quedar obsoleta.
- **Accesos de personas**: quitar de GitHub, Vercel, Supabase, Stripe y Resend a quien ya no trabaje en el proyecto, y regenerar las claves si tenía acceso a ellas.
- **Copia de seguridad**: el plan gratuito de Supabase no incluye copias descargables con restauración a un momento concreto. Exportar la base de datos (`npx supabase db dump`) y guardarla en un sitio seguro, o pasar a Pro, que incluye copias diarias.

### Cada año

- **Renovar el dominio** (cuando exista). Activar la renovación automática y tener la tarjeta de pago al día: si caduca, la web y los emails dejan de funcionar.
- **Revisar los textos legales** (aviso legal, privacidad, cookies, condiciones de venta) y la política de devoluciones.
- **Revisar los costes** de todos los servicios frente a los ingresos.

### Si algo se rompe en producción

1. En Vercel → **Deployments**, elegir el último despliegue que funcionaba → **Promote to Production**. La web vuelve a la versión anterior en segundos.
2. Arreglar el error en una rama `fix/…`, probarlo en la Preview y hacer merge.

---

## 5. Documentación relacionada

- [Índice de la documentación](README.md)
- [Documentación técnica](tecnica.md): arquitectura, base de datos, variables de entorno, arranque en local y decisiones técnicas.
- [Guía de uso](guia-de-uso.md): el panel de administración para Laura y Sara.
- [Mejoras hechas con Claude Code](mejoras-claude-code.md).
- [README del repositorio](../README.md) y [plan de trabajo](../plan.md).
