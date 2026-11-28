import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../../src/index';
import { handleError, normalizeThrownValue } from '../../src/middleware/errors';
import { requestLogger } from '../../src/middleware/request-logger';

describe('Worker HTTP responses', () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports liveness without PostgreSQL bindings', async () => {
    const response = await worker.request('/api/v1/health');
    const requestId = response.headers.get('X-Request-Id');

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('application/json');
    expect(requestId).toMatch(/^[\da-f-]{36}$/i);
    expect(await response.json()).toEqual({ status: 'ok' });
    expect(console.info).toHaveBeenCalledWith(expect.stringContaining('"route":"/api/v1/health"'));
    expect(console.info).toHaveBeenCalledWith(expect.stringContaining(`"requestId":"${requestId}"`));
  });

  it('returns a JSON 404 and omits unmatched URLs from the log', async () => {
    const response = await worker.request('/api/v1/private-token?key=private-value');

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Ruta no encontrada.' },
    });
    expect(console.info).toHaveBeenCalledTimes(1);
    expect(console.info).toHaveBeenCalledWith(expect.stringContaining('"status":404'));
    expect(console.info).not.toHaveBeenCalledWith(expect.stringContaining('private-'));
  });

  it('reports unexpected errors with a request ID and safe log fields', async () => {
    const app = new Hono().use(requestLogger).onError(handleError).get('/failure', () => {
      throw new Error('private-connection-string');
    });
    const response = await app.request('/failure');
    const requestId = response.headers.get('X-Request-Id');

    expect(response.status).toBe(500);
    expect(requestId).toMatch(/^[\da-f-]{36}$/i);
    expect(await response.json()).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Ocurrió un error interno.' },
    });
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining(`"requestId":"${requestId}"`));
    expect(console.error).not.toHaveBeenCalledWith(expect.stringContaining('private-'));
  });

  it.each([
    [401, 'WWW-Authenticate', 'Bearer'],
    [429, 'Retry-After', '60'],
  ] as const)('preserves status %i and the %s header with a safe JSON body', async (status, name, value) => {
    const app = new Hono().onError(handleError).get('/expected-error', () => {
      throw new HTTPException(status, {
        res: new Response('private-error-message', {
          headers: { [name]: value, 'X-Internal': 'private-header' },
        }),
      });
    });
    const response = await app.request('/expected-error');

    expect(response.status).toBe(status);
    expect(response.headers.get(name)).toBe(value);
    expect(response.headers.has('X-Internal')).toBe(false);
    expect(await response.json()).toEqual({
      error: { code: 'REQUEST_ERROR', message: 'No se pudo procesar la solicitud.' },
    });
  });

  it('normalizes rejections that are not Error instances', async () => {
    const app = new Hono()
      .use(requestLogger)
      .use(normalizeThrownValue)
      .onError(handleError)
      .get('/failure', () => Promise.reject('private-rejection'));
    const response = await app.request('/failure');

    expect(response.status).toBe(500);
    expect(response.headers.has('X-Request-Id')).toBe(true);
    expect(await response.json()).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Ocurrió un error interno.' },
    });
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('"status":500'));
    expect(console.error).not.toHaveBeenCalledWith(expect.stringContaining('private-rejection'));
  });
});
