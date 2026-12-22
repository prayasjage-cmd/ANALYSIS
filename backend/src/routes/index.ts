import { Router } from 'express';
import type { SystemServiceDeps } from '../services/systemService.js';
import { createHealthRouter } from './health.js';
import { createSystemRouter } from './system.js';
import { createMapsRouter } from './maps.js';

export function createApiRouter(deps: SystemServiceDeps): Router {
  const router = Router();

  router.use('/health', createHealthRouter(deps.config));
  router.use('/system', createSystemRouter(deps));
  router.use('/maps', createMapsRouter());

  return router;
}
