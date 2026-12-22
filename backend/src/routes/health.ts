import { Router } from 'express';
import type { ServerEnv } from '@bgmi/shared';
import { getHealthResponse } from '../services/systemService.js';

export function createHealthRouter(config: ServerEnv): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.status(200).json(getHealthResponse(config));
  });

  return router;
}
