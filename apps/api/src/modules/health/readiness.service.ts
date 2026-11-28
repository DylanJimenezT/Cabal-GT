import type { DatabaseBindings } from '../../config/env';
import { probeDatabase } from './readiness.repository';

export async function checkReadiness(bindings: DatabaseBindings): Promise<void> {
  await probeDatabase(bindings);
}
