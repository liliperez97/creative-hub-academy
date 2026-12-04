# Tres mejoras hechas con Claude Code

Academia Creativa se generó con Lovable. Al pasar el proyecto a Claude Code, en local y con ramas y Pull Requests, aparecieron tres problemas que Lovable no resolvía bien. Este documento explica cada uno con el mismo esquema:

- **Problema**: qué fallaba.
- **Por qué Claude Code**: qué tenía Claude Code que no tenía Lovable.
- **Prompt**: el texto exacto que se escribió, copiado del historial de la sesión.
- **Resultado**: qué cambió y cómo se comprobó.

Las tres se hicieron el 17 de noviembre de 2026, antes de las partes de Stripe y emails.

---

## 1. Arrancar el proyecto en local

### Problema

Al instalar las dependencias y arrancar la app en el Mac, la portada mostraba «Catálogo no disponible», aunque el código estaba bien. Había dos causas:

1. **Faltaban las claves de Supabase en el servidor.** La app las lee de `.env`, pero `npm run dev` no cargaba ese archivo. En Lovable se cargan solas, así que el problema nunca se había visto.
2. **El proxy de la red de la empresa.** La conexión pasa por un proxy que inspecciona el tráfico seguro con su propio certificado. Node.js no confiaba en ese certificado y bloqueaba todas las peticiones a Supabase.

### Por qué Claude Code y no Lovable

Lovable ejecuta la app en sus propios servidores, fuera de esta red. Desde allí, el proxy y la carga del `.env` en el Mac no existen, así que el error no se podía reproducir ni investigar.

Claude Code trabaja en el mismo ordenador que da el error. Pudo:
- reproducir la consulta a Supabase fuera de Vite;
- revisar las variables de entorno y el proceso del servidor;
- encontrar el certificado del proxy.

### Prompt

> Sí, arráncala

Fue la respuesta a la propuesta de arrancar la app, justo después de importar el repositorio con «Quiero importar un proyecto desde GitHub».

### Resultado

- La app arranca en local con el catálogo de Supabase (10 cursos), sin tocar el código de la app.
- Hay un script nuevo, `npm run dev:local`, que:
  - carga el `.env` (`--env-file=.env`);
  - usa los certificados del sistema (`--use-system-ca`), así que funciona con y sin proxy.
- El README lo explica en «Arrancar en local», y en «Problemas frecuentes» recoge los dos síntomas: «Catálogo no disponible» y las conexiones bloqueadas por el proxy.

---

## 2. Vulnerabilidades de las dependencias

### Problema

Al instalar, `npm` avisó de 2 vulnerabilidades graves:

| Paquete | Versión | Riesgo | Corrección |
|---|---|---|---|
| **Vite** | 8.1.5 | Fallos de seguridad en el servidor de desarrollo | 8.3.8, actualización menor |
| **Zod** | 3.25 | Podía agotar la memoria al validar listas muy grandes | v4, versión mayor que puede romper código |

La solución automática, `npm audit fix --force`, actualiza a ciegas y puede romper la app.

### Por qué Claude Code y no Lovable

En Lovable no se ve la salida de `npm audit` ni se controla cómo se actualiza cada paquete. Tampoco se ejecutan los tests antes y después de un cambio.

Claude Code, antes de tocar nada:
- comprobó dónde se usaba Zod: 3 archivos, solo con funciones que no cambian en la v4;
- guardó el punto de partida: 18 tests pasando y sin errores de tipos.

Después actualizó cada paquete por separado y repitió todas las comprobaciones.

### Prompt

> Si aparece, soluciona las vulnerabilidades

### Resultado

- Commit `e09703c` «Actualiza Vite y Zod para corregir vulnerabilidades».
- `npm audit` da **0 vulnerabilidades**.
- Solo cambiaron `package.json` y el archivo de dependencias (`bun.lock`). El código de la app no hizo falta tocarlo.
- Comprobaciones: los 18 tests pasan, no hay errores de tipos y la versión de producción se genera sin errores.
- Se reinició el servidor con la nueva versión de Vite: carga la portada y la página de un curso.
- Liliana probó a mano, con sesión iniciada, el login, el soporte y el editor de cursos, que validan los datos con Zod.

---

## 3. Limpieza del código generado

### Problema

La app funcionaba, pero el código generado por Lovable era difícil de mantener:

- **Archivos comprimidos en muy pocas líneas.** Por ejemplo, el editor de cursos tenía 8,5 KB en 16 líneas. Así no se puede leer, revisar en un Pull Request ni ver qué cambia en GitHub.
- **Código sin usar:**
  - 8 imports y variables;
  - las funciones `getCourse` y `setSession`;
  - el componente `hero-carousel.tsx`, que se quedó huérfano al quitar el carrusel de la portada.
- **Código repetido.** La comprobación «¿es administrador?» estaba copiada 3 veces.
- **Una función obsoleta,** `inputValidator()`, que hacía salir un aviso al arrancar.

### Por qué Claude Code y no Lovable

El código que generaba Lovable no seguía el formato que el propio proyecto define en `.prettierrc`, y lo que dejaba de usarse se quedaba en el proyecto.

Claude Code puede revisar el proyecto entero con las herramientas del propio proyecto: Prettier, ESLint, el comprobador de tipos y los tests. Además, buscó qué componentes y funciones no se importaban desde ningún sitio. Así se limpia con seguridad, sin cambiar el funcionamiento.

### Prompt

> He revisado que funciona iniciar sesión, el soporte y el editor de cursos. Analiza el código actual y limpialo en caso de que veas que no está fino.

La primera respuesta se interrumpió por un error de la herramienta, y el trabajo se retomó con «Inténtalo de nuevo».

### Resultado

- Commit `d17fca8` «Limpieza de código: formato, código sin usar y comprobación de admin unificada».
- 43 archivos con el formato del proyecto. Es el cambio con más líneas, pero solo afecta a la presentación.
- El código sin usar, eliminado, incluido `hero-carousel.tsx`.
- Una sola función `isAdmin`, en [`src/lib/roles.ts`](../src/lib/roles.ts), que usan el soporte y el editor de cursos.
- `inputValidator()` sustituido por `validator()`.
- No se tocaron los archivos de Supabase que generaba Lovable, como pedía `AGENTS.md`.
- Comprobaciones:
  - tipos correctos;
  - el linter da 0 errores;
  - los 18 tests pasan y la versión de producción se genera sin errores;
  - con el servidor reiniciado cargan la portada, un curso y el login.
- Liliana probó después el soporte y el editor con sesión iniciada.

Gracias a esta limpieza, los Pull Requests posteriores (Stripe, emails) muestran solo los cambios reales y se pueden revisar línea a línea.

---

## Lo que tienen en común

| | Lovable | Claude Code |
|---|---|---|
| Dónde trabaja | En sus servidores | En el mismo ordenador y red que el proyecto |
| Comprobaciones | Vista previa | Tests, tipos, linter y build antes y después de cada cambio |
| Cómo llegan los cambios | Directo a `main` | Commits explicados y, desde la Parte 1, ramas y Pull Requests |
| Herramientas del proyecto | No las ejecuta | Usa `npm audit`, Prettier, ESLint y Vitest |
