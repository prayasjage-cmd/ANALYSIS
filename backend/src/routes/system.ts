import { Router } from 'express';
import { getSystemInfoResponse, type SystemServiceDeps } from '../services/systemService.js';

export function createSystemRouter(deps: SystemServiceDeps): Router {
  const router = Router();

  router.get('/info', (_req, res) => {
    res.status(200).json(getSystemInfoResponse(deps));
  });

  return router;
}
