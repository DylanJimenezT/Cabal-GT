# API de Cabal GT

Desde la raíz del repositorio, con Node.js 24 y la versión de pnpm indicada en `package.json`:

```sh
pnpm install --frozen-lockfile
export CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE='postgres://local:local@127.0.0.1:5432/local'
pnpm --filter @cabal-gt/api dev
```

En PowerShell sustituye la línea `export` por `$env:CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE = 'postgres://local:local@127.0.0.1:5432/local'`. Wrangler exige esta variable para iniciar con el binding configurado; el ejemplo usa credenciales ficticias y permite probar liveness incluso sin PostgreSQL. Readiness responderá 503 mientras la base no esté disponible.

Consulta `http://localhost:8787/api/v1/health`. El Worker devuelve HTTP 200 con `{"status":"ok"}` y un encabezado `X-Request-Id` para correlacionar la solicitud con el log. El endpoint comprueba que la API está activa y funciona sin credenciales de base de datos.

`GET /api/v1/readiness` comprueba la disponibilidad de PostgreSQL mediante `SELECT 1` ejecutado con Drizzle. Devuelve HTTP 200 y `{"status":"ok"}` si la consulta y el cierre de la conexión terminan correctamente; ante un error de configuración, conexión o consulta devuelve HTTP 503 con un mensaje genérico. Cada solicitud vuelve a comprobar la base de datos, de modo que puede recuperarse después de una falla. La respuesta incluye `Cache-Control: no-store` para evitar resultados obsoletos. `health` permanece independiente de esta comprobación. Las respuestas incluyen `X-Request-Id`.

Ejecuta las verificaciones desde la raíz:

```sh
pnpm --filter @cabal-gt/api lint
pnpm --filter @cabal-gt/api typecheck
pnpm --filter @cabal-gt/api test
pnpm --filter @cabal-gt/api build
```

El build genera el bundle local de Wrangler en `apps/api/dist` mediante `--dry-run`. ESLint comprueba los límites entre la web y la API y las dependencias estáticas entre rutas, servicios, repositorios e infraestructura.

## PostgreSQL

Para usar PostgreSQL local con Wrangler, sustituye el valor de `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` por la conexión local real y mantenla fuera del repositorio. Este modo conecta directamente a PostgreSQL y no comprueba el servicio Hyperdrive remoto. En entornos sin el binding, el código también acepta `DATABASE_URL` en `apps/api/.dev.vars` según el ejemplo: solo permite hosts loopback y el parámetro `sslmode`; el modo predeterminado verifica el certificado y `?sslmode=disable` permite PostgreSQL local sin TLS.

`withDatabase` abre una conexión por operación y la cierra al terminar, incluso cuando falla la conexión o la consulta. Las consultas Drizzle se ejecutan dentro del callback. Hyperdrive administra el pool hacia PostgreSQL; el cliente no se comparte entre solicitudes. El binding `HYPERDRIVE` existente tiene prioridad sobre `DATABASE_URL`. El TLS entre Hyperdrive y Supabase debe conservar `verify-full` y la CA de Supabase. [Guía de Cloudflare para Supabase](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/) · [TLS de Hyperdrive](https://developers.cloudflare.com/hyperdrive/configuration/tls-ssl-certificates-for-hyperdrive/)

Para comprobar la integración real sin un despliegue permanente, inicia el Worker desde `apps/api` con `pnpm exec wrangler dev --remote` y consulta `/api/v1/readiness` en la URL local indicada por Wrangler. HTTP 200 confirma que la consulta terminó correctamente; para acreditar que llegó a Supabase es necesario que el binding remoto apunte a la configuración Hyperdrive esperada y que su caché esté desactivado. No imprimas cadenas de conexión ni credenciales. Las pruebas automatizadas usan un cliente simulado y por sí solas no verifican la conexión remota.

Las migraciones SQL se gestionan en `supabase/migrations/`.

## Informe de validación — TASK-002

El usuario reportó una validación manual con `wrangler dev --remote` y el Hyperdrive real: `GET /api/v1/health` respondió HTTP 200 con `{"status":"ok"}`, y `GET /api/v1/readiness` respondió HTTP 200 con `{"status":"ok"}` y `Cache-Control: no-store`. Según la configuración indicada para esta prueba, Hyperdrive conecta con Supabase y tiene la caché desactivada. La respuesta de readiness acredita la consulta en ese recorrido; el resultado manual fue proporcionado por el usuario y no se volvió a ejecutar durante esta actualización.

En la validación local anterior, lint, generación de tipos y TypeScript, 36 pruebas automatizadas y el build de Wrangler con `--dry-run` aprobaron mediante los binarios locales equivalentes a los scripts del proyecto. En un Worker local, health respondió 200 y readiness respondió 503 sin PostgreSQL disponible. Las pruebas automatizadas simulan el cliente y cubren fallos de conexión y consulta, timeout y recuperación; no demuestran esos escenarios contra Hyperdrive y PostgreSQL reales.

Quedan sin verificar de forma independiente el timeout y la recuperación ante una interrupción real, así como los ajustes remotos de `verify-full`, CA de Supabase y caché desactivada. En la validación local anterior, `pnpm` no pudo acceder al lock de su almacén y Wrangler no pudo escribir sus logs fuera del entorno permitido; los comandos equivalentes de comprobación terminaron correctamente. No se ejecutaron migraciones remotas ni despliegues permanentes.
