# Documentación de Academia Creativa

Punto de entrada a toda la documentación del proyecto. Empieza por el documento que corresponda a tu perfil.

| Si eres…                                   | Empieza por                                 | Qué encontrarás                                                                                         |
| ------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Laura o Sara** (uso diario de la web)    | [Guía de uso](guia-de-uso.md)               | Crear y publicar cursos, ver métricas, buscar alumnos, resolver problemas de acceso y dar acceso manual |
| **Responsable del negocio**                | [Entrega al cliente](entrega-al-cliente.md) | Accesos, qué incluye la entrega y qué queda para la fase 2, pasos antes de cobrar y mantenimiento       |
| **Desarrollador** que mantiene el proyecto | [Documentación técnica](tecnica.md)         | Arquitectura, modelo de datos, variables de entorno, arranque en local y decisiones técnicas            |

## Todos los documentos

1. **[Documentación técnica](tecnica.md)**
   1. [Arquitectura](tecnica.md#1-arquitectura): tecnologías, cómo se conectan y dónde está cada cosa.
   2. [Base de datos](tecnica.md#2-base-de-datos): diagrama del modelo de datos, seguridad y migraciones.
   3. [Variables de entorno](tecnica.md#3-variables-de-entorno): claves de Supabase, Stripe, Resend y Vercel, y dónde se gestionan.
   4. [Arrancar el proyecto en local](tecnica.md#4-arrancar-el-proyecto-en-local): paso a paso.
   5. [Decisiones técnicas](tecnica.md#5-decisiones-técnicas): las cinco más importantes y por qué.
2. **[Guía de uso](guia-de-uso.md)** (no técnica)
   1. [Crear y publicar un curso nuevo](guia-de-uso.md#2-crear-y-publicar-un-curso-nuevo)
   2. [Ver las métricas](guia-de-uso.md#3-ver-las-métricas)
   3. [Buscar un alumno y resolver problemas de acceso](guia-de-uso.md#4-buscar-un-alumno-y-resolver-problemas-de-acceso)
   4. [Dar acceso manual a un curso](guia-de-uso.md#5-dar-acceso-manual-a-un-curso)
3. **[Entrega al cliente](entrega-al-cliente.md)**
   1. [Lista de accesos](entrega-al-cliente.md#1-lista-de-accesos): URLs, servicios y repositorio.
   2. [Alcance](entrega-al-cliente.md#2-alcance-qué-está-incluido-y-qué-no): entregado y fase 2.
   3. [Antes de cobrar de verdad](entrega-al-cliente.md#3-antes-de-cobrar-de-verdad)
   4. [Plan de mantenimiento](entrega-al-cliente.md#4-plan-de-mantenimiento)

## Otros documentos

- [README del repositorio](../README.md): resumen del proyecto, arranque rápido y flujo de trabajo con ramas.
- [Plan de trabajo](../plan.md): las fases del proyecto y lo que se hizo en cada una.
- [Mejoras hechas con Claude Code](mejoras-claude-code.md): tres mejoras con su problema, prompt y resultado.
- [`.env.example`](../.env.example): todas las variables de entorno, explicadas.
- [`supabase/migrations`](../supabase/migrations): historial completo del esquema de la base de datos.

## Enlaces rápidos

- Producción: https://creative-hub-academy.vercel.app
- Staging: https://creative-hub-academy-git-staging-lili-perez-builder.vercel.app
- Repositorio: https://github.com/liliperez97/creative-hub-academy
