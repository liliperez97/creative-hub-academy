# Tres mejoras hechas con Claude Code

Academia Creativa se generó con Lovable. En noviembre de 2026 el proyecto pasó a desarrollarse en local con Claude Code, con ramas, Pull Requests y despliegue en Vercel. Este documento explica tres mejoras que en Lovable no se podían resolver bien, con el mismo esquema para cada una:

- **Problema**: qué faltaba o qué fallaba.
- **Por qué Claude Code**: qué tenía Claude Code que no tenía Lovable.
- **Prompt**: el texto exacto que se escribió, copiado del historial de la sesión.
- **Resultado**: qué cambió y cómo se comprobó.

| Mejora                  | Fecha        | Pull Request |
| ----------------------- | ------------ | ------------ |
| 1. Emails con Resend    | 3 dic 2026   | #4, #9 y #11 |
| 2. Códigos de descuento | 4 dic 2026   | #6           |
| 3. Animaciones y scroll | 4–5 dic 2026 | #7           |

---

## 1. Emails con Resend y página de Emails en Administración

### Problema

La academia no enviaba ningún email propio. Laura había pedido tres en el brief: bienvenida, confirmación de compra con el nombre del curso en el asunto y recordatorio para quien lleva más de dos semanas sin entrar. Había dos problemas:

1. **Resend no estaba instalado.** El proyecto de Lovable no tenía ninguna integración de emails: ni la clave, ni el código de envío, ni las plantillas.
2. **Administración no tenía acceso a los emails.** Aunque se enviaran, nadie podía ver cómo eran las plantillas, mandarse una prueba ni saber qué alumnos estaban inactivos para enviarles el recordatorio.

### Por qué Claude Code y no Lovable

- **El envío tiene que ser fiable, no solo bonito.** Un email de confirmación no puede salir dos veces si Stripe reenvía el webhook, ni perderse si Resend falla. Claude Code diseñó una marca en la base de datos que se pone antes de enviar y se quita si el envío falla (`sendOnce`), y lo cubrió con tests.
- **Cambios en la base de datos controlados.** Las fechas de envío necesitaban columnas nuevas. Claude Code las creó como una migración en `supabase/migrations`, revisable en el Pull Request, en vez de tocar el esquema a mano.
- **Depurar con las herramientas reales.** Cuando los emails no llegaban, Claude Code pudo leer la respuesta de la API de Resend, revisar las variables de entorno en local y en Vercel, y encontrar la causa.
- **Lógica que se puede probar.** La detección de alumnos inactivos es una función pura, probada con los casos límite (13, 14 y 15 días, acceso revocado, curso completado…). En Lovable no se ejecutan tests.

### Prompt

La Parte 3 del encargo, pegada para crear el plan:

> Configura los emails transaccionales que Laura pidió explícitamente en el brief. Tres emails que tienen que funcionar: Email de bienvenida […] Confirmación de compra […] Recordatorio de actividad […]

Y el mensaje que arrancó el trabajo, una vez creada la cuenta de Resend:

> Vale, desinstalado Lovable de Github y creada la cuenta de Resend, te he dejado el API Key en el archivo .env y en Vercel

### Resultado

- **Tres emails con la identidad de la academia**, escritos en React y firmados por Laura (`src/lib/emails/`):
  - bienvenida al entrar por primera vez con la cuenta confirmada;
  - confirmación de compra, con el curso en el asunto y un enlace directo;
  - recordatorio de actividad para quien lleva más de 14 días sin actividad.
- **Página Administración → Emails**: vista previa de las tres plantillas, botón «Enviarme una prueba» con la dirección a elegir y lista de alumnos inactivos con envío del recordatorio, uno a uno o a todos.
- **Cada email sale una sola vez**, gracias a las fechas de envío guardadas en la base de datos (migración `20261203172845_emails.sql`).
- **Problemas encontrados y resueltos por el camino:**
  - No llegaba nada porque la clave de Resend estaba guardada entre comillas en `.env` y en Vercel.
  - Sin dominio propio, Resend solo entrega al email de la cuenta. Se añadió la variable `EMAIL_TEST_TO`, que desvía todos los emails a esa dirección con el destinatario real en el asunto (PR #9).
  - Al volver a comprar un curso que ya se había tenido, la confirmación no salía porque se reutilizaba la fecha de envío de la compra anterior. Se corrigió en el PR #11. Falta probarlo con una recompra real en staging.
- **Comprobado:** tests de la detección de inactivos y del envío único, y emails recibidos en Gmail desde la Preview y desde staging.

---

## 2. Códigos de descuento con Stripe

### Problema

No había forma de hacer promociones: ni un 20 % en Black Friday, ni un código para exalumnos o colaboradores. Además, si se aplicaba un descuento, Administración → Ventas habría mostrado el precio del curso en vez de lo que se había cobrado de verdad.

### Por qué Claude Code y no Lovable

Manejar Stripe desde Lovable es complicado:

- **El pago se confirma en el servidor, con un webhook firmado.** El código descontado hay que leerlo de la sesión de pago de Stripe, que solo lo da si se pide expresamente (`expand`). Claude Code consultó cómo funciona la API de Stripe y lo resolvió en el webhook y en la página de éxito.
- **Casos que se ven poco.** Un código del 100 % deja la compra en «sin pago necesario» (`no_payment_required`) en vez de «pagada», y tenía que dar acceso igualmente. Claude Code lo detectó y lo cubrió con tests.
- **Claves de test y varios entornos.** Las pruebas se hicieron en la Preview de la rama, con las claves de test y su propio webhook, sin tocar producción hasta el merge.
- **Diagnóstico con datos reales.** En la primera compra de prueba el código no se guardó. Claude Code comprobó en la base de datos que la compra la había registrado producción, que aún tenía el código anterior, y corrigió esa fila con permiso.

### Prompt

> Vamos con 3 mejoras a nivel de producto

Claude Code propuso tres: valoraciones reales, lección de muestra gratis y códigos de descuento. La respuesta fue:

> No me convencen, solo la de los código de descuento

### Resultado

- **Campo «Añadir código promocional» en el pago de Stripe.** Los cupones y códigos se crean en el panel de Stripe, que controla las fechas, los límites de uso y los primeros pedidos.
- **Cada compra guarda el código y lo descontado**, con las columnas `discount_code` y `discount_amount` (migración `20261204141832_discount_codes.sql`).
- **Administración → Ventas** cuenta lo cobrado de verdad y tiene una tabla «Códigos de descuento». El email de confirmación muestra la línea del descuento.
- **Un código del 100 % también da acceso al curso.**
- **Aprendido por el camino:** en Stripe, el nombre del cupón no es el código. Hay que crear el código promocional dentro del cupón. Quedó explicado en el README.
- **Comprobado:** tests del registro de la compra con descuento, y compra de prueba en la Preview con `ACADEMIACREATIVA20`, que quedó en Ventas y en el email de confirmación.

---

## 3. Animaciones y scroll en la portada

### Problema

La portada era muy estática: un titular, unas cifras y una lista de cursos sin movimiento. Había que darle un efecto «wow» y que el scroll fuera activando animaciones, sin perder legibilidad ni que funcionara en móvil.

### Por qué Claude Code y no Lovable

- **Iterar en una rama, sin tocar producción.** Cada propuesta se veía en la Preview de la rama `feature/paneles`. Lo que no convencía se deshacía con git (`git revert`) y no llegaba nunca a la web real. En Lovable los cambios iban directamente a `main`.
- **Ver el resultado como lo ve un visitante.** Claude Code abría la página en el navegador integrado, hacía scroll, pasaba el ratón por las tarjetas y comprobaba las capturas en ordenador y móvil, en vez de suponer cómo quedaba.
- **Trabajar a partir de referencias.** Claude Code abría las referencias de Pinterest (incluidos los vídeos) para entender el efecto antes de implementarlo.
- **Control del rendimiento y la accesibilidad.** Las animaciones usan la librería `motion`, se desactivan con «reducir movimiento» del sistema, y los vídeos solo se descargan al pasar el ratón.

### Prompt

> Vale, pues ya tenemos la primera nueva funcionalidad con la página de Emails, la segunda con los códigos de descuento y la tercera va a ser darle un efecto wow visual.
>
> He encontrado estas dos referencias, y me gustaría aplicarlas (primero en una rama). Y también que el scroll vaya ejecutando animaciones, ya que ahora es una página muy estática.

A partir de ahí fueron prompts cortos de dirección de arte, entre ellos:

> No me convence el carrusel. Volvemos al formato Grid por ahora, quiero que trabajes en el diseño en scroll, también ten en cuenta el formato responsive

> Vamos a eliminar la pantalla intermedia entre la card y el detalle del curso. Navegamos directamente al detalle

> Incluye los videos generados en las portadas https://creative-hub-academy.lovable.app

> Me gustan estos efectos de zoom en el scroll, prueba a aplicarlos

### Resultado

- **Se probaron y descartaron:** paneles que se abrían a pantalla completa, un carrusel, una galería de láminas en la pared, la inclinación de las tarjetas hacia el cursor y un «bote» de las portadas. Ninguno llegó a producción.
- **Lo que quedó (PR #7):**
  - Catálogo en cuadrícula. Al pulsar una tarjeta, su portada y su título viajan hasta la página del curso (View Transitions del navegador).
  - Al pasar el ratón, cada portada reproduce un vídeo corto de su objeto girando. La cámara de «Dirección de arte» además hace un flash.
  - Al hacer scroll: titulares que entran línea a línea, contadores, una franja de disciplinas que se desliza, pasos que se apilan y un cierre con la palabra «creativa.» que sube.
  - Zoom al hacer scroll: las portadas y la foto de Laura se alejan hasta su tamaño, y los testimonios se abren a todo el ancho.
- **Corregido por el camino:** el botón «Explorar cursos» invadía la franja de cifras al hacer scroll, y el bloque de testimonios recortaba el texto en móvil.
- **Comprobado:** tipos, linter, tests y build sin errores; revisado en el navegador en ordenador y en ancho de móvil, y en producción tras el merge.

---

## Lo que tienen en común

|                                     | Lovable                         | Claude Code                                                                  |
| ----------------------------------- | ------------------------------- | ---------------------------------------------------------------------------- |
| Dónde se prueba                     | Directamente en la web          | En una rama con su Preview y, después, en staging                            |
| Servicios externos (Stripe, Resend) | Difícil de configurar y depurar | Variables de entorno por entorno, webhooks y respuestas de la API a la vista |
| Base de datos                       | Cambios sin historial           | Migraciones en `supabase/migrations`, revisadas en el Pull Request           |
| Comprobaciones                      | Vista previa                    | Tests, tipos, linter, build y revisión en el navegador                       |
| Si algo no convence                 | Se rehace encima                | Se revierte con git y producción no se entera                                |

**Cuándo usar cada uno:** Lovable sirve para generar rápido una primera versión de la interfaz. Para todo lo que toca dinero, datos de alumnos o servicios externos, o cuando hay que iterar un diseño sin romper la web real, Claude Code da más control y deja rastro de cada decisión.

## Mejoras anteriores

Antes de estas tres, Claude Code resolvió otras tres cuestiones al importar el proyecto, el 17 de noviembre de 2026. Están en el historial de commits:

- **Arrancar en local:** faltaban las claves de Supabase en el servidor y el proxy de la empresa bloqueaba las conexiones. Se añadió `npm run dev:local`.
- **Vulnerabilidades:** Vite y Zod actualizados con tests y build comprobados (commit `e09703c`).
- **Limpieza del código generado:** formato, código sin usar y una sola comprobación de administrador (commit `d17fca8`).
