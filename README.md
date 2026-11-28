# Cabal GT

Plataforma guatemalteca para comparar precios de un mismo producto y descubrir alternativas según características y presupuesto. Cabal GT no vende productos: conecta al usuario con los comercios.

## Stack

- Web: Next.js + TypeScript; API: Hono + TypeScript, Zod y Drizzle.
- Datos: PostgreSQL en Supabase; autenticación con Supabase Auth cuando se implemente.
- Hosting: dos Cloudflare Workers independientes, un monorepo pnpm.
- Futuro: scraping y matching en Python, pgvector y Workers AI.

## Estructura objetivo

```text
apps/web/            # interfaz pública y SEO
apps/api/            # API REST y lógica de negocio
packages/contracts/  # contratos HTTP compartidos
supabase/            # migraciones SQL
services/            # procesamiento de datos (futuro)
.agents/skills/      # arquitectura, implementación y referencias para agentes
.codex/agents/       # roles de implementación, revisión y QA
AGENTS.md            # reglas globales y verificación
```

## Estado

Fase inicial: definir el harness, inicializar web y API y establecer contratos. Los servicios de procesamiento y las funciones de IA quedan fuera de esta fase. Se priorizan los planes gratuitos y el MVP de tecnología en Guatemala.

## Desarrollo

Requisitos previstos: Node.js compatible con las versiones seleccionadas, pnpm y Wrangler. Los comandos de instalación, ejecución y pruebas se documentarán cuando se inicialicen las aplicaciones. No versionar credenciales.

Para agentes, [AGENTS.md](AGENTS.md) indica qué skills combinar según la tarea y cuándo delegar en los roles de implementación, revisión y QA.
