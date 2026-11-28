import { z } from 'zod';

const postgresUrlSchema = z.url({ protocol: /^postgres(?:ql)?$/ }).refine((value) => {
  const url = URL.parse(value);
  return Boolean(url && url.hostname && url.username && url.pathname.length > 1 && !url.hash);
});
const hyperdriveBindingsSchema = z.object({
  HYPERDRIVE: z.object({ connectionString: postgresUrlSchema }).optional(),
});
const localBindingsSchema = z.object({ DATABASE_URL: postgresUrlSchema });

export type DatabaseBindings = z.input<typeof hyperdriveBindingsSchema>
  & Partial<z.input<typeof localBindingsSchema>>;

const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

export function readDatabaseConfig(bindings: unknown) {
  const hyperdrive = hyperdriveBindingsSchema.safeParse(bindings);
  if (!hyperdrive.success) {
    throw new Error('Invalid Hyperdrive binding for PostgreSQL');
  }
  if (hyperdrive.data.HYPERDRIVE) {
    return { connectionString: hyperdrive.data.HYPERDRIVE.connectionString };
  }

  const local = localBindingsSchema.safeParse(bindings);
  if (!local.success) {
    throw new Error('Missing or invalid local PostgreSQL binding');
  }

  const url = new URL(local.data.DATABASE_URL);
  const sslModes = url.searchParams.getAll('sslmode');
  const [sslMode] = sslModes;
  if (
    !loopbackHosts.has(url.hostname) ||
    url.searchParams.size !== sslModes.length ||
    sslModes.length > 1 ||
    (sslMode !== undefined && sslMode !== 'verify-full' && sslMode !== 'disable')
  ) {
    throw new Error('Invalid local PostgreSQL connection settings');
  }

  // TLS is configured explicitly so URI options cannot weaken verification.
  url.search = '';
  return {
    connectionString: url.toString(),
    ssl: sslMode === 'disable' ? false : { rejectUnauthorized: true },
  };
}
