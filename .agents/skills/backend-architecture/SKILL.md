---
name: backend-architecture
description: Define and review Cabal GT backend boundaries, public HTTP contracts, catalog rules, and persistence. Use when designing, implementing, or reviewing apps/api, packages/contracts, or Supabase schema and migrations.
---

# Arquitectura backend — Cabal GT

## Objetivo y límites
API REST con Hono + TypeScript estricto, Zod, Drizzle ORM y PostgreSQL en Supabase. Monolito modular por funcionalidades, desplegado como Worker independiente. No requiere un proceso Node persistente. Prioriza costo bajo, integridad del catálogo y claridad.

## Estructura objetivo (crear bajo demanda)

El árbol describe el destino del scaffold. Comprueba qué archivos, scripts y módulos existen antes de usarlos.

```text
apps/api/
  src/
    modules/
      products/
        products.routes.ts
        products.service.ts
        products.repository.ts
        products.schema.ts
        products.types.ts
      categories/
      brands/
      stores/
      listings/
      prices/
      search/
      comparisons/
    infrastructure/
      database/
        client.ts
        schema/
      supabase/
    middleware/              # auth, cors, errores, logging
    shared/                  # errores, constantes y utilidades comunes
    config/
      env.ts
    app.ts                   # composición y registro de rutas
    index.ts                 # entrada del Worker
  tests/
    unit/
    integration/
  package.json
  tsconfig.json
  wrangler.jsonc
  drizzle.config.ts
```

Usuarios, favoritos y alertas se incorporan cuando se soliciten. No crees módulos vacíos ni interfaces por cada clase sin utilidad real.

## Flujo y dependencias
`HTTP -> middleware -> route -> service -> repository -> Drizzle -> PostgreSQL`

- Routes: validan entrada con Zod, usan el contexto autenticado en rutas protegidas, llaman al servicio y convierten el resultado a HTTP. El SQL vive en repositorios y las reglas de negocio en servicios.
- Services: reglas, coordinación y transacciones de casos de uso. No dependen del contexto Hono; reciben datos validados y dependencias explícitas. Otros módulos se consumen por sus interfaces públicas, sin dependencias circulares.
- Repositories: consultas, persistencia, selección de columnas y mapeo necesario. No conocen HTTP ni deciden reglas comerciales. Evita un repositorio genérico y abstracciones que no aporten valor.
- `infrastructure/` implementa conexiones y adaptadores; `app.ts` compone dependencias y middlewares. Usa bindings de Worker y contexto de petición, no conexiones mutables globales incompatibles con el runtime.

## Contratos y dominio
- API bajo `/api/v1`. Usa `packages/contracts` para esquemas Zod y DTOs HTTP públicos. Separa entidades de Drizzle de las respuestas; modifica productor y consumidores coordinadamente al cambiar un contrato.
- Sigue el formato de errores y paginación existente; si no existe, define uno pequeño y consistente antes de extenderlo. Usa códigos HTTP apropiados y no expongas stack traces, SQL o credenciales.
- Producto canónico y publicación de tienda son entidades diferentes. Variantes incompatibles (capacidad, modelo, condición, etc.) no deben fusionarse. Identificadores GTIN/MPN y atributos verificables tienen prioridad sobre similitud textual.
- Precios en GTQ y tipos SQL `numeric`; evita aritmética monetaria con punto flotante. En contratos nuevos representa importes decimales como cadenas salvo convención existente explícita. Usa UTC, restricciones de integridad y claves UUID para entidades nuevas donde corresponda.
- Búsqueda y listados con límites de paginación, filtros validados y orden estable. Usa consultas parametrizadas y evita N+1. No confundas ausencia de precio o stock con cero.

## Persistencia, seguridad y Cloudflare
- `supabase/migrations/` es la fuente de verdad del esquema. Drizzle mapea y consulta; no crea una segunda historia de migraciones. Cambios de esquema y mapeos se revisan juntos. No ejecutes migraciones remotas sin autorización.
- Usa un driver compatible con Workers, preferentemente `pg` + Drizzle a través de Hyperdrive si se adopta, con Node.js compatibility según la configuración vigente. Si no hay conexión configurada, verifica documentación oficial y prueba en runtime Worker antes de fijarla. No añadas Hyperdrive ni servicios externos automáticamente.
- Secrets con bindings de Wrangler/Cloudflare y archivos locales ignorados. No uses claves de servicio desde el navegador. Valida JWT de Supabase mediante mecanismos soportados (firma, emisor, audiencia, expiración); aplica autorización por recurso, no solo autenticación.
- Aplica mínimo privilegio. Si usas conexión directa con un rol privilegiado, RLS no sustituye la autorización de Hono. Habilita RLS y políticas/grants explícitos en tablas expuestas por la Data API; no expongas tablas internas ni funciones privilegiadas sin revisión.
- CORS por orígenes autorizados, límites a entradas y paginación, logging sin secretos ni datos sensibles. No uses caché compartida para respuestas de usuarios. Evita procesamiento CPU intensivo y tareas de larga duración dentro de solicitudes.
- IA futura: pgvector en Supabase y Workers AI como proveedor de embeddings; no introducirlos en esta fase. No inventes vectores ni dependencias locales en el flujo HTTP público. Scraping y matching Python serán procesos separados.

## Criterios de cierre
- [ ] Route, service y repository conservan responsabilidades separadas.
- [ ] Entradas, contrato, errores, permisos y efectos sobre datos verificados.
- [ ] Compatible con el runtime Worker; sin credenciales ni recursos de pago nuevos no autorizados.
- [ ] Migraciones y Drizzle coherentes si hubo cambios; pruebas ejecutadas o limitación documentada.
