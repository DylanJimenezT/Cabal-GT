import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Client } from 'pg';
import { readDatabaseConfig, type DatabaseBindings } from '../../config/env';

export async function withDatabase<T>(
  bindings: DatabaseBindings,
  query: (db: NodePgDatabase) => Promise<T>,
): Promise<T> {
  const client = new Client({
    ...readDatabaseConfig(bindings),
    connectionTimeoutMillis: 5_000,
    query_timeout: 10_000,
  });

  const connectionFailure = new Promise<never>((_, reject) => {
    client.on('error', reject);
  });

  const execute = async () => {
    await client.connect();
    return query(drizzle({ client }));
  };

  let result: T;
  try {
    result = await Promise.race([execute(), connectionFailure]);
  } catch (error) {
    try {
      await client.end();
    } catch {
      // Keep the original connection or query failure.
    }
    throw error;
  }

  await client.end();
  return result;
}
