# API de Cabal GT

Desde la raíz del repositorio, con Node.js 24 y la versión de pnpm indicada en `package.json`:

```sh
pnpm install --frozen-lockfile
pnpm --filter @cabal-gt/api dev
```

Consulta `http://localhost:8787/api/v1/health`. El Worker devuelve HTTP 200 con `{"status":"ok"}` y un encabezado `X-Request-Id` para correlacionar la solicitud con el log. El endpoint comprueba que la API está activa y funciona sin credenciales de base de datos.

Ejecuta las verificaciones desde la raíz:

```sh
pnpm --filter @cabal-gt/api lint
pnpm --filter @cabal-gt/api typecheck
pnpm --filter @cabal-gt/api test
pnpm --filter @cabal-gt/api build
```

El build genera el bundle local de Wrangler en `apps/api/dist` mediante `--dry-run`. ESLint comprueba los límites entre la web y la API y las dependencias estáticas entre rutas, servicios, repositorios e infraestructura.

## PostgreSQL

Para usar PostgreSQL local, configura `DATABASE_URL` en `apps/api/.dev.vars` según el ejemplo. El archivo local está ignorado. Se aceptan únicamente hosts loopback y el parámetro `sslmode`. El modo predeterminado es TLS con verificación de certificado. Agrega `?sslmode=disable` si el PostgreSQL local funciona sin TLS.

`withDatabase` abre una conexión por operación y la cierra al terminar. Las consultas Drizzle se ejecutan dentro del callback. Para conectar a un proyecto Supabase, configura en Cloudflare un binding `HYPERDRIVE` con el URI del panel **Connect** de Supabase y un rol con los permisos que necesite la operación. Configura el TLS de la conexión entre Hyperdrive y Supabase con `verify-full` y la CA de Supabase. El binding tiene prioridad sobre `DATABASE_URL` y se agrega a Wrangler cuando exista el recurso. [Guía de Cloudflare para Supabase](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/) · [TLS de Hyperdrive](https://developers.cloudflare.com/hyperdrive/configuration/tls-ssl-certificates-for-hyperdrive/)

Las migraciones SQL se gestionan en `supabase/migrations/`.
