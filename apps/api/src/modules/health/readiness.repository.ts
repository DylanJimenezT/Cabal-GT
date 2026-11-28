import { sql } from 'drizzle-orm';
import type { DatabaseBindings } from '../../config/env';
import { withDatabase } from '../../infrastructure/database/client';

export async function probeDatabase(bindings: DatabaseBindings): Promise<void> {
  await withDatabase(bindings, async (db) => {
    await db.execute(sql`SELECT 1`);
  });
}
