import { createMiddleware } from 'hono/factory';
import { routePath } from 'hono/route';

const standardMethods = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);

export const requestLogger = createMiddleware(async (context, next) => {
  const startedAt = performance.now();
  const requestId = crypto.randomUUID();
  context.header('X-Request-Id', requestId);
  await next();

  const { method } = context.req;
  const { status } = context.res;
  const entry = JSON.stringify({
    event: 'http_request',
    requestId,
    route: routePath(context),
    method: standardMethods.has(method) ? method : 'OTHER',
    status,
    durationMs: Math.round(performance.now() - startedAt),
  });

  if (status >= 500) {
    console.error(entry);
  } else {
    console.info(entry);
  }
});
