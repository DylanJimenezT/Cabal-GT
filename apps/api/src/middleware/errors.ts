import type { ErrorHandler, NotFoundHandler } from 'hono';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

const forwardedErrorHeaders = ['Retry-After', 'WWW-Authenticate'];

export const normalizeThrownValue = createMiddleware(async (_context, next) => {
  try {
    await next();
  } catch (error) {
    throw error instanceof Error ? error : new Error('Request failed with a non-Error value');
  }
});

export const notFound: NotFoundHandler = (context) =>
  context.json({ error: { code: 'NOT_FOUND', message: 'Ruta no encontrada.' } }, 404);

export const handleError: ErrorHandler = (error, context) => {
  const status = error instanceof HTTPException ? error.status : 500;

  if (error instanceof HTTPException && error.res) {
    for (const header of forwardedErrorHeaders) {
      const value = error.res.headers.get(header);
      if (value !== null) {
        context.header(header, value);
      }
    }
  }

  if (status === 404) {
    return notFound(context);
  }
  if (status < 500) {
    return context.json(
      { error: { code: 'REQUEST_ERROR', message: 'No se pudo procesar la solicitud.' } },
      status,
    );
  }
  return context.json(
    { error: { code: 'INTERNAL_ERROR', message: 'Ocurrió un error interno.' } },
    status,
  );
};
