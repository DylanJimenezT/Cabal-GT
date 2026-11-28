---
name: backend-implementation
description: Implement and test executable Cabal GT API code in apps/api, including routes, validation, services, repositories, and middleware. Use for API scaffolding, fixes, and test changes.
---

# Cabal GT — Backend implementation

## Start with the task

- Follow [backend-architecture](../backend-architecture/SKILL.md) for boundaries, catalog rules and migrations. For Hono details, consult the relevant section of the [upstream reference](../hono/SKILL.md) under the project rules in [AGENTS.md](../../../AGENTS.md).
- Inspect the affected module, public contract, schema, package versions and tests that exist. During initial scaffolding, add the minimum entry point, configuration and tests required by the task. Verify new framework APIs against the selected versions.
- Define expected inputs, outputs, failure cases and authorization before coding. Implement the smallest complete vertical slice. Reuse established conventions over the illustrative patterns below.
- Do not invent database fields, endpoints, dependencies, credentials or business rules. Do not scaffold unrelated modules.

## TypeScript and Hono

- Use strict TypeScript, inferred Zod types and explicit public contracts. Avoid `any`, unsafe casts, non-null assertions and suppressing compiler errors. Treat external data as unknown until validated.
- Compose routers with `app.route()`; export a Worker-compatible app or fetch handler. Do not use Express middleware or a persistent Node listener. Type Worker bindings and request variables; read bindings from `c.env` at request time.
- Validate HTTP inputs using `@hono/zod-validator` where installed, or the project's equivalent. Consume `c.req.valid(...)`, not the raw input again. Bound strings, pagination and numeric ranges. Validate query, params and JSON as applicable.
- Keep handlers focused on HTTP. Pass plain typed values to services and inject dependencies explicitly; keep SQL in repositories. Await work that must finish before a response.
- Reuse the established validation-error mapping and `app.onError` handler; return appropriate HTTP statuses, preserve intentional HTTP errors, and never expose internal exception details.

Illustrative route with a local query schema to show validation and service delegation. For a public endpoint, import its shared schema and response DTO from `packages/contracts`. Adapt the example to the module's existing error mapping.

```ts
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';

const querySchema = z.object({
  q: z.string().trim().min(1).max(120).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

type SearchQuery = z.infer<typeof querySchema>;
type ProductSummary = { id: string; name: string };
type ProductService = {
  search(input: SearchQuery): Promise<ProductSummary[]>;
};

export function createProductRoutes(service: ProductService) {
  return new Hono().get('/', zValidator('query', querySchema), async (c) => {
    const products = await service.search(c.req.valid('query'));
    return c.json({ data: products }, 200);
  });
}
```

Mount the module under `/api/v1`. Reuse the existing router or compose it in `app.ts` if scaffolding the API is in scope. For services that need Worker bindings, receive them at request time and reuse a request-scoped factory when one already exists.

## Services and persistence

- Implement business rules in services as independently testable functions or classes. Use transactions for related writes requiring atomicity. Keep side effects explicit.
- Use Drizzle typed queries with parameterized values, selected columns, bounded results and stable ordering; use an allowlist for dynamic sort fields. Avoid N+1 queries and fetching entire tables for filtering.
- Enforce authorization before protected reads and writes. Validate identity and resource ownership; do not trust user-supplied roles or IDs as proof of access. Never log secrets.

## Tests and verification

- Use the configured test runner for service and route tests. Hono route tests can use `app.request()` with local or mocked bindings. Use a Worker-compatible test environment for behavior that depends on actual runtime bindings. If scaffolding includes tests and no runner exists, choose a compatible runner within that scope.
- Cover success and the relevant invalid input, not-found, authorization, or failure paths. Assert the response status and shape.
- For the sample route, verify a valid query calls the service with parsed values and an invalid limit returns 400 without calling the service.
- For smoke requests, use the project's scripts or the Hono CLI via pnpm if the CLI is already installed and compatible with the configured runtime. Use local or test data.
- Run the applicable repository checks and report executed commands, results and missing checks according to `AGENTS.md`.

## Targeted references

- Routing: https://hono.dev/docs/api/routing
- Validation: https://hono.dev/docs/guides/validation
- Tests: https://hono.dev/docs/guides/testing
- Workers: https://hono.dev/docs/getting-started/cloudflare-workers
- Hono CLI: https://hono.dev/docs/agents/cli
