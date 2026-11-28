import { Hono } from 'hono';
import type { DatabaseBindings } from './config/env';
import { handleError, normalizeThrownValue, notFound } from './middleware/errors';
import { requestLogger } from './middleware/request-logger';
import { healthRoutes } from './modules/health/health.routes';

export const app = new Hono<{ Bindings: DatabaseBindings }>();

app.use(requestLogger);
app.use(normalizeThrownValue);
app.onError(handleError);
app.notFound(notFound);
app.route('/api/v1', healthRoutes);
