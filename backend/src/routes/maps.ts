import { Router } from 'express';
import { getMapCatalogResponse } from '../services/systemService.js';

export function createMapsRouter(): Router {
  const router = Router();

  router.get('/catalog', (_req, res) => {
    res.status(200).json(getMapCatalogResponse());
  });

  return router;
}
