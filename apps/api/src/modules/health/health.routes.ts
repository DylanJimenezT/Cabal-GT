import { Hono } from 'hono';
import type { DatabaseBindings } from '../../config/env';
import { checkReadiness } from './readiness.service';

export const healthRoutes = new Hono<{ Bindings: DatabaseBindings }>()
  .get('/health', (context) => context.json({ status: 'ok' } as const, 200))
  .get('/readiness', async (context) => {
    context.header('Cache-Control', 'no-store');
    try {
      await checkReadiness(context.env);
      return context.json({ status: 'ok' } as const, 200);
    } catch {
      return context.json(
        { error: { code: 'SERVICE_UNAVAILABLE', message: 'Servicio temporalmente no disponible.' } },
        503,
      );
    }
  });
