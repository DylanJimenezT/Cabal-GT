import { EventEmitter } from 'node:events';
import type { ClientConfig } from 'pg';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { withDatabase } from '../../src/infrastructure/database/client';

const pg = vi.hoisted(() => ({
  create: vi.fn<(config: ClientConfig, client: EventEmitter) => void>(),
  connect: vi.fn<() => Promise<void>>(),
  end: vi.fn<() => Promise<void>>(),
}));

vi.mock('pg', async (importOriginal) => {
  const original = await importOriginal<typeof import('pg')>();
  return {
    ...original,
    Client: class extends EventEmitter {
      connect = pg.connect;
      end = pg.end;

      constructor(config: ClientConfig) {
        super();
        pg.create(config, this);
      }
    },
  };
});

describe('withDatabase', () => {
  const connectionString = 'postgresql://cabal@hyperdrive.example:5432/cabal';
  const bindings = { HYPERDRIVE: { connectionString } };

  beforeEach(() => {
    vi.resetAllMocks();
    pg.connect.mockResolvedValue(undefined);
    pg.end.mockResolvedValue(undefined);
  });

  it('connects before querying and always closes the Postgres client', async () => {
    const query = vi.fn(async (db: { execute: unknown }) => {
      expect(db.execute).toBeTypeOf('function');
      expect(pg.connect).toHaveBeenCalledTimes(1);
      expect(pg.end).not.toHaveBeenCalled();
      return 42;
    });

    await expect(withDatabase(bindings, query)).resolves.toBe(42);
    expect(pg.create).toHaveBeenCalledWith(expect.objectContaining({
      connectionString,
      connectionTimeoutMillis: 5_000,
      query_timeout: 10_000,
    }), expect.any(EventEmitter));
    expect(pg.end).toHaveBeenCalledTimes(1);
  });

  it('closes the client when an operation fails', async () => {
    const failure = new Error('query failed');
    const query = vi.fn<() => Promise<never>>().mockRejectedValue(failure);

    await expect(withDatabase(bindings, query)).rejects.toBe(failure);
    expect(pg.end).toHaveBeenCalledTimes(1);
  });

  it('cleans up after a rejected connection without executing the operation', async () => {
    const failure = new Error('connection failed');
    pg.connect.mockRejectedValueOnce(failure);
    const query = vi.fn<() => Promise<void>>();

    await expect(withDatabase(bindings, query)).rejects.toBe(failure);
    expect(query).not.toHaveBeenCalled();
    expect(pg.end).toHaveBeenCalledTimes(1);
  });

  it('rejects if the connection emits an error while the callback waits between queries', async () => {
    const failure = new Error('socket closed unexpectedly');
    const query = vi.fn(async () => {
      const client = pg.create.mock.calls[0]?.[1];
      expect(client).toBeDefined();

      setTimeout(() => client?.emit('error', failure), 0);
      await new Promise((resolve) => setTimeout(resolve, 20));
      return 42;
    });

    await expect(withDatabase(bindings, query)).rejects.toBe(failure);
    expect(pg.end).toHaveBeenCalledTimes(1);
  });

  it('keeps the original failure when closing the connection also fails', async () => {
    const failure = new Error('query failed');
    pg.end.mockRejectedValueOnce(new Error('shutdown failed'));
    const query = vi.fn<() => Promise<never>>().mockRejectedValue(failure);

    await expect(withDatabase(bindings, query)).rejects.toBe(failure);
    expect(pg.end).toHaveBeenCalledTimes(1);
  });
});
