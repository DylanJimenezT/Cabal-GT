import { EventEmitter } from 'node:events';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../../src/index';

const pg = vi.hoisted(() => ({
  connect: vi.fn<() => Promise<void>>(),
  query: vi.fn(),
  end: vi.fn<() => Promise<void>>(),
}));

vi.mock('pg', () => ({
  Client: class extends EventEmitter {
    connect = pg.connect;
    query = pg.query;
    end = pg.end;
  },
}));

describe('readiness', () => {
  const env = { HYPERDRIVE: { connectionString: 'postgresql://cabal@hyperdrive.example/cabal' } };

  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    pg.connect.mockResolvedValue(undefined);
    pg.query.mockResolvedValue({ rows: [{ '?column?': 1 }] });
    pg.end.mockResolvedValue(undefined);
  });

  afterEach(() => vi.restoreAllMocks());

  it('executes SELECT 1 through Drizzle and closes the connection', async () => {
    const response = await worker.request('/api/v1/readiness', {}, env);

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ status: 'ok' });
    expect(pg.query).toHaveBeenCalledWith(expect.objectContaining({ text: 'SELECT 1' }), []);
    expect(pg.end).toHaveBeenCalledTimes(1);
  });

  it('returns a safe 503 on query failure and recovers on a later request', async () => {
    pg.query.mockRejectedValueOnce(new Error('private-connection-string'));
    const failed = await worker.request('/api/v1/readiness', {}, env);
    const health = await worker.request('/api/v1/health');
    const recovered = await worker.request('/api/v1/readiness', {}, env);

    expect(failed.status).toBe(503);
    expect(failed.headers.get('Cache-Control')).toBe('no-store');
    expect(await failed.json()).toEqual({
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Servicio temporalmente no disponible.' },
    });
    expect(health.status).toBe(200);
    expect(recovered.status).toBe(200);
    expect(pg.connect).toHaveBeenCalledTimes(2);
    expect(pg.end).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('private-connection-string');
  });

  it('returns 503 when the binding is missing or connection fails', async () => {
    const missing = await worker.request('/api/v1/readiness');
    pg.connect.mockRejectedValueOnce(new Error('private-connection-string'));
    const unavailable = await worker.request('/api/v1/readiness', {}, env);

    expect(missing.status).toBe(503);
    expect(unavailable.status).toBe(503);
    expect(pg.query).not.toHaveBeenCalled();
    expect(pg.end).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(await unavailable.json())).not.toContain('private-connection-string');
  });

  it('returns 503 on a query timeout and recovers on the next request', async () => {
    pg.query.mockRejectedValueOnce(new Error('Query read timeout'));

    const timedOut = await worker.request('/api/v1/readiness', {}, env);
    const recovered = await worker.request('/api/v1/readiness', {}, env);

    expect(timedOut.status).toBe(503);
    expect(JSON.stringify(await timedOut.json())).not.toContain('timeout');
    expect(recovered.status).toBe(200);
    expect(pg.end).toHaveBeenCalledTimes(2);
  });
});
