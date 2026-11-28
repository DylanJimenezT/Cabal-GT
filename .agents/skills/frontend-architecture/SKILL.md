---
name: frontend-architecture
description: Guide Cabal GT web architecture in apps/web. Use when designing, implementing, or reviewing routes, user interface, SEO, or consumption of public API contracts.
---

# Arquitectura frontend — Cabal GT

## Objetivo y límites
Construir una web responsive, accesible y optimizada para búsquedas de productos en Guatemala. Next.js App Router + TypeScript estricto. La API Hono es la frontera del catálogo y la lógica comercial. Despliegue independiente en Cloudflare Workers.

## Estructura objetivo (crear bajo demanda)

```text
apps/web/
  src/
    app/                     # rutas, layouts, metadata y composición
      (public)/              # inicio, buscar, productos/[slug], categorias/[slug]
      (auth)/                # login y registro, cuando se implementen
      (account)/             # cuenta, favoritos y alertas, más adelante
      layout.tsx
      globals.css
    features/
      products/
        components/
        api/
        hooks/
      search/
      comparisons/
    components/
      ui/                    # primitivas visuales reutilizables
      layout/                # header, footer, navegación
      common/                # piezas compartidas del sitio
    lib/
      api/                   # cliente HTTP, errores y configuración
      supabase/              # autenticación, cuando sea necesaria
    config/                  # configuración pública/servidor separada
  public/
  tests/
  package.json
  next.config.ts
  wrangler.jsonc
```

No crees carpetas vacías ni features que no se estén implementando. Conserva los nombres existentes si el proyecto ya tiene una convención equivalente.

## Reglas de arquitectura
- `app/` compone rutas y features; no contiene lógica comercial ni componentes grandes reutilizables. Las features pueden consumir `components/`, `lib/` y contratos, nunca archivos internos de otras features sin una interfaz pública clara.
- Server Components por defecto. Usa `use client` solo cuando necesites eventos, estado local, hooks del navegador o APIs web. Mantén las fronteras cliente/servidor explícitas.
- Estado de búsqueda, filtros y paginación en la URL cuando deba compartirse o restaurarse. Estado local para UI. No añadas un gestor global de estado sin una necesidad concreta.
- Centraliza el transporte HTTP en `lib/api/`. Los adaptadores por feature consumen `/api/v1` con los DTOs y esquemas públicos de `packages/contracts/` cuando corresponda. No importes `apps/api/src` ni esquemas Drizzle.
- No consultes el catálogo directamente desde Supabase. El cliente de Supabase, cuando exista, se limita al flujo de autenticación aprobado. Nunca expongas claves privadas ni datos de servidor mediante `NEXT_PUBLIC_*`.
- Trata respuestas, parámetros, formularios y datos de tiendas como no confiables. Representa errores HTTP, cancelación de peticiones y respuestas vacías sin inventar resultados.
- SEO: páginas públicas con HTML indexable, metadata por producto, URLs canónicas y sitemap/robots coherentes cuando se implementen. Evita indexar páginas privadas y combinaciones de filtros sin valor. Datos estructurados solo con datos reales y verificables.
- Interfaz en español; formato GTQ con `Intl.NumberFormat`. Muestra moneda, tienda, disponibilidad y última verificación cuando el contrato lo permita; distingue precio desconocido de cero. No inventes descuentos ni stock.
- Accesibilidad: HTML semántico, navegación por teclado, foco visible, etiquetas y estados de carga/error/vacío. Diseño móvil primero; reutiliza componentes y tokens visuales existentes.
- Cloudflare Workers: evita dependencias exclusivas de un servidor Node persistente o del filesystem local. Usa el adaptador configurado en el repo. Si el scaffold de despliegue está en el alcance y no existe adaptador, valida la compatibilidad con las versiones elegidas antes de fijarlo. No uses caché pública para contenido privado.

## Flujo de trabajo
1. Identifica la ruta, la feature, el contrato HTTP y los componentes existentes que se verán afectados. Si falta un endpoint y su implementación está en el alcance, sigue la ruta de API de [AGENTS.md](../../../AGENTS.md). Si queda fuera del alcance, documenta la dependencia.
2. Decide qué se renderiza en servidor y qué requiere cliente. Reutiliza las primitivas antes de crear otras.
3. Implementa el caso normal y los estados de carga, vacío y error relevantes. Si usas mocks, decláralos y aísla su uso del entorno productivo.
4. Añade pruebas para comportamiento o transformaciones modificadas. Ejecuta lint, typecheck, tests y build/preview de Cloudflare disponibles; verifica la ruta y responsive si hay entorno de navegador.

## Criterios de cierre
- [ ] Rutas y componentes respetan las fronteras; no hay acceso directo al catálogo ni secretos en cliente.
- [ ] Contrato HTTP, estados de UI, accesibilidad y SEO aplicable revisados.
- [ ] No se agregaron dependencias ni features fuera de alcance.
- [ ] Verificaciones pertinentes ejecutadas o bloqueo documentado.
