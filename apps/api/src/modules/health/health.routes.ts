import { Hono } from 'hono';

export const healthRoutes = new Hono().get('/health', (context) =>
  context.json({ status: 'ok' } as const, 200),
);
