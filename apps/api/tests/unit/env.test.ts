import { describe, expect, it } from 'vitest';
import { readDatabaseConfig } from '../../src/config/env';

describe('PostgreSQL bindings', () => {
  const localUrl = 'postgresql://cabal_test@127.0.0.1:5432/cabal';
  const hyperdriveUrl = 'postgresql://cabal@hyperdrive.example:5432/cabal';

  it('uses Hyperdrive before a local connection string', () => {
    expect(readDatabaseConfig({
      HYPERDRIVE: { connectionString: hyperdriveUrl },
      DATABASE_URL: 'invalid-local-url',
    })).toEqual({ connectionString: hyperdriveUrl });
  });

  it('reads the connection string from a binding getter', () => {
    class HyperdriveBinding {
      get connectionString() {
        return hyperdriveUrl;
      }
    }

    expect(readDatabaseConfig({ HYPERDRIVE: new HyperdriveBinding() }))
      .toEqual({ connectionString: hyperdriveUrl });
  });

  it('uses verified TLS by default for a local connection', () => {
    expect(readDatabaseConfig({ DATABASE_URL: localUrl })).toEqual({
      connectionString: localUrl,
      ssl: { rejectUnauthorized: true },
    });
  });

  it('allows opting out of TLS on loopback and strips the URI flag', () => {
    expect(readDatabaseConfig({ DATABASE_URL: `${localUrl}?sslmode=disable` })).toEqual({
      connectionString: localUrl,
      ssl: false,
    });
  });

  it.each([
    undefined,
    {},
    { HYPERDRIVE: { connectionString: 'https://db.example' }, DATABASE_URL: localUrl },
    { HYPERDRIVE: { connectionString: 'postgresql:invalid' }, DATABASE_URL: localUrl },
    { DATABASE_URL: 'invalid-local-url' },
    { DATABASE_URL: 'https://db.example' },
    { DATABASE_URL: 'postgresql://user@db.example/db?sslmode=disable' },
    { DATABASE_URL: 'postgresql://user@db.example/db' },
    { DATABASE_URL: `${localUrl}?sslmode=require` },
    { DATABASE_URL: `${localUrl}?sslmode=disable&sslmode=verify-full` },
    { DATABASE_URL: `${localUrl}?host=db.example&sslmode=disable` },
  ])('rejects invalid or missing bindings (%j)', (bindings) => {
    expect(() => readDatabaseConfig(bindings)).toThrow(/PostgreSQL/);
  });
});
