# Guía de uso del panel de administración

Para Laura y Sara. Explica las tareas del día a día sin necesidad de saber programar.

**Contenido**

1. [Entrar en la administración](#1-entrar-en-la-administración)
2. [Crear y publicar un curso nuevo](#2-crear-y-publicar-un-curso-nuevo)
3. [Ver las métricas](#3-ver-las-métricas)
4. [Buscar un alumno y resolver problemas de acceso](#4-buscar-un-alumno-y-resolver-problemas-de-acceso)
5. [Dar acceso manual a un curso](#5-dar-acceso-manual-a-un-curso)
6. [Otras tareas: incidencias, emails y códigos de descuento](#6-otras-tareas)
7. [Qué hacer si algo no funciona](#7-qué-hacer-si-algo-no-funciona)

---

## 1. Entrar en la administración

1. Ve a **https://creative-hub-academy.vercel.app** y pulsa **Entrar**.
2. Inicia sesión con tu email y tu contraseña.
3. Arriba a la derecha aparece el botón **Administración**. Si hay incidencias pendientes, lleva un número.

El menú de administración tiene cuatro apartados:

| Apartado              | Para qué                                                            |
| --------------------- | ------------------------------------------------------------------- |
| **Cursos**            | Crear, editar, publicar y pausar cursos                             |
| **Alumnado**          | Buscar alumnos, ver su progreso, dar o quitar accesos e incidencias |
| **Métricas / Ventas** | Ingresos, ventas por curso, alumnos nuevos y códigos de descuento   |
| **Emails**            | Ver los emails automáticos y enviar recordatorios                   |

> ¿No ves el botón **Administración**? Tu cuenta es de alumna. Pide a la persona técnica que le dé permisos de administración (es un paso de un minuto). Cada persona del equipo debe tener su propia cuenta: no compartáis contraseñas.

---

## 2. Crear y publicar un curso nuevo

Un curso nuevo se guarda **sin publicar** (en pausa). Así puedes prepararlo con calma; los visitantes no lo ven hasta que lo publiques.

### Paso 1: crear el curso

1. Ve a **Administración → Cursos** y pulsa **Crear curso**.
2. Rellena:
   - **Título**: el nombre del curso tal como lo verán los alumnos.
   - **Descripción**: de qué trata y para quién es.
   - **Precio (€)**: el precio final, IVA incluido.
   - **Categoría**: Diseño, Branding, Ilustración, Motion…
3. Pulsa **Guardar** (arriba a la derecha). Puedes guardar tantas veces como quieras.

### Paso 2: el temario

El temario se organiza en **módulos**, y cada módulo tiene **lecciones**.

1. Pulsa **+ Módulo** y escribe su título (por ejemplo, «Módulo 1 · Fundamentos»).
2. Dentro del módulo, pulsa **Añadir lección**. Para cada lección elige:
   - **Título**.
   - **Tipo**: _Vídeo_, _Texto_ o _Descarga_.
   - **Duración**, como texto (por ejemplo, «12 min»).
3. Añade el contenido:
   - **Vídeo** o **Descarga**: pulsa **Seleccionar archivo** y elige el archivo del ordenador. Máximo **50 MB** por archivo. Las descargas pueden ser PDF, ZIP, PNG, JPG, SVG o TXT.
   - **Texto**: escríbelo en el recuadro que aparece.
4. Para cambiar el orden de los módulos usa las flechas ↑ ↓ (o arrástralos desde el icono ⋮⋮). La papelera borra un módulo o una lección.
5. Pulsa **Guardar**. Los archivos se suben en ese momento: espera a ver el mensaje «Curso y materiales guardados» antes de cerrar la página.

> Los vídeos de más de 50 MB hay que comprimirlos antes (por ejemplo, exportándolos a 1080p). Si un archivo no se sube, el resto del curso sí se guarda: vuelve a seleccionarlo y guarda otra vez.

### Paso 3: publicar

1. Vuelve a **Administración → Cursos** (enlace «← Volver al catálogo»).
2. Busca el curso en la lista. Tiene la etiqueta **Pausado**.
3. Pulsa **Publicar**. Desde ese momento aparece en la web y se puede comprar.

**Pausar un curso** (botón **Pausar**) lo quita del catálogo y ya no se puede comprar, pero **los alumnos que ya lo tienen siguen viéndolo**. Úsalo para retirar un curso o para hacer cambios grandes.

**Editar un curso** que ya existe: lápiz ✎ junto al curso. Cambiar el título no rompe los enlaces ni los materiales ya subidos.

> **Portada.** Desde el panel no se puede subir la portada. Un curso nuevo se publica con una portada genérica; para ponerle la suya (y el vídeo que se reproduce al pasar el ratón), envía la imagen a la persona técnica. Está previsto en la [fase 2](entrega-al-cliente.md#2-alcance-qué-está-incluido-y-qué-no).

---

## 3. Ver las métricas

Ve a **Administración → Métricas / Ventas**.

1. **Elige el periodo**: botones **7 días**, **30 días** o **90 días** (arriba a la derecha).
2. **Comprueba que el selector «Datos» dice «Datos reales».** La opción «Muestra ficticia» enseña números inventados para ver cómo queda el panel; no la uses para tomar decisiones.

Qué significa cada dato:

| Dato                           | Qué es                                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| **Ingresos del periodo**       | Lo cobrado de verdad en ese periodo. Si alguien usó un código de descuento, cuenta lo que pagó, no el precio. |
| **Transacciones**              | Número de compras pagadas.                                                                                    |
| **Nuevos alumnos**             | Cuentas creadas en el periodo (hayan comprado o no).                                                          |
| **Ticket medio**               | Ingresos ÷ transacciones.                                                                                     |
| **Ideas que crecen** (gráfico) | Ingresos de cada día.                                                                                         |
| **Ingresos por curso**         | Qué cursos facturan más.                                                                                      |
| **Códigos de descuento**       | Cada código usado: cuántas veces, cuánto se descontó y cuánto se cobró.                                       |
| **Los más elegidos**           | Cursos con más ventas.                                                                                        |
| **Finalización media**         | Porcentaje medio de lecciones completadas, contando todos los cursos que tienen los alumnos.                  |

Ten en cuenta:

- Los **accesos manuales** (regalos, becas) **no** cuentan como ventas.
- Mientras Stripe esté en **modo test**, las compras de prueba aparecen como ventas. Cuando se active el cobro real, se limpiarán (ver el [documento de entrega](entrega-al-cliente.md)).
- Para ver cada pago con detalle (devoluciones, comisiones, factura), entra en el panel de **Stripe** → Pagos.

---

## 4. Buscar un alumno y resolver problemas de acceso

### Buscar

1. Ve a **Administración → Alumnado**.
2. Escribe en el buscador parte del **nombre o del email**. La lista se filtra mientras escribes.
3. Pulsa **Detalle ↗** en el alumno.

La ficha del alumno muestra arriba sus cifras (cursos adquiridos, activos, lecciones y cursos completados), su fecha de alta y su última lección completada. Tiene tres pestañas:

- **Cursos y progreso**: cada curso que tiene, con su barra de progreso.
- **Gestionar accesos**: todos los cursos, con **Activo** o **Sin acceso**.
- **Incidencias**: lo que ha escrito a soporte, para responder desde ahí.

Para volver a la lista: **← Volver a Alumnado**.

### Problemas habituales

**«He pagado y no veo el curso»**

1. Busca al alumno y abre **Gestionar accesos**. Si el curso está **Activo**, pídele que cierre sesión y vuelva a entrar, o que recargue la página.
2. Si está **Sin acceso**, comprueba el pago en **Stripe → Pagos**, buscando su email.
   - Si el pago aparece como **Correcto**: dale acceso manual (ver [punto 5](#5-dar-acceso-manual-a-un-curso)) y avisa a la persona técnica, porque el acceso debería haberse activado solo.
   - Si no hay pago o fue **rechazado**: el cobro no se hizo. Dile que vuelva a intentarlo con otra tarjeta.

**«No encuentro al alumno en el buscador»**

Probablemente se registró con otro email. Pregúntale con qué email entra. Las cuentas de administración no aparecen en la lista.

**«No puedo entrar / he olvidado la contraseña»**

- Si dice «Email o contraseña incorrectos», comprueba que usa el email con el que se registró.
- Si es una cuenta nueva, tiene que pulsar antes el enlace del email de confirmación (mirar en spam).
- Para cambiar la contraseña hay que enviarle un enlace de recuperación. De momento lo hace la persona técnica desde Supabase (**Authentication → Users → el alumno → Send password recovery**). El botón «¿Has olvidado tu contraseña?» en la web está en la fase 2.

**«No me ha llegado el email de compra»**

Mientras no haya un dominio propio verificado, **todos los emails se desvían al email de la cuenta de Resend**, no al alumno (ver el [documento de entrega](entrega-al-cliente.md)). El acceso no depende del email: el alumno entra en **Mi aprendizaje** y ahí tiene el curso.

**«Quiero que le quitéis el acceso»** (devolución, error…)

Abre **Gestionar accesos** y pulsa **✕** en el curso. La devolución del dinero se hace aparte, en **Stripe → Pagos → Reembolsar**: quitar el acceso no devuelve el dinero y devolver el dinero no quita el acceso.

---

## 5. Dar acceso manual a un curso

Sirve para regalos, becas, colaboraciones o para arreglar un pago que no activó el acceso. **No se cobra nada** y no aparece en las ventas.

1. **Administración → Alumnado**, busca a la persona y pulsa **Detalle ↗**.
   - Si todavía no tiene cuenta, pídele que se registre primero en la web (botón **Entrar** → crear cuenta).
2. Abre la pestaña **Gestionar accesos**.
3. En el curso que quieras, pulsa **+** y confirma «¿Dar acceso a este curso?».
4. Aparece «Acceso actualizado» y el curso pasa a **Activo**. La persona lo verá al entrar (o al recargar la página).

Para **quitar el acceso**, el mismo sitio con **✕**. El progreso y las notas del alumno se conservan: si vuelves a darle acceso, sigue donde lo dejó.

---

## 6. Otras tareas

### Responder incidencias (Sara)

Los alumnos las envían desde **Mi aprendizaje → Ayuda y soporte**. Se ven en **Administración → Alumnado**, al final de la página («Incidencias recibidas»), o en la pestaña **Incidencias** de cada alumno.

1. Lee la incidencia y escribe la respuesta. Pulsa **Enviar respuesta**: el alumno la ve en su panel.
2. Cuando esté resuelta, pulsa **Marcar como resuelta**. Si vuelve a surgir, **Reabrir**.

### Emails

En **Administración → Emails**:

- **Plantillas**: cómo son los tres emails automáticos (bienvenida, confirmación de compra y recordatorio). Para ver cómo llega uno, escribe tu email y pulsa **Enviar prueba**.
- **Recordatorio de actividad**: lista de alumnos que llevan más de 14 días sin entrar a un curso que tienen. Puedes pulsar **Enviar** en un alumno o **Enviar a los pendientes** para todos los que aún no lo han recibido. La columna «Recordatorio» muestra si ya se le envió; en ese caso el botón dice **Reenviar**.

La bienvenida y la confirmación de compra salen solas; no hay que hacer nada.

### Códigos de descuento

Se crean en el panel de **Stripe**, no en la web:

1. Stripe → **Catálogo de productos → Cupones → Crear cupón**: el descuento (por ejemplo, 20 % o 10 €) y, si quieres, fecha de fin y límite de usos.
2. Dentro del cupón, **Añadir código promocional**: el texto que escribirá el alumno (por ejemplo, `VERANO20`). El nombre del cupón **no** es el código.
3. Los alumnos lo escriben en «Añadir código promocional» en la página de pago. Los usos aparecen en **Métricas / Ventas → Códigos de descuento**.

---

## 7. Qué hacer si algo no funciona

1. **Recarga la página** y vuelve a intentarlo.
2. Si sigue fallando, apunta **qué estabas haciendo, en qué página, con qué alumno y el mensaje de error** (una captura de pantalla ayuda mucho).
3. Escribe a la persona técnica de mantenimiento con esos datos.

Nunca borres alumnos ni cursos directamente en Supabase o Stripe para «arreglar» algo: puede dejar compras o accesos descolgados.
