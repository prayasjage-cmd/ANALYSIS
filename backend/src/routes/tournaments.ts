import { Router } from 'express';
import {
  createTournamentInputSchema,
  tournamentIdParamSchema,
  tournamentListQuerySchema,
  updateTournamentInputSchema,
  updateTournamentStatusInputSchema,
} from '@bgmi/shared';
import type { TournamentRepository } from '../database/repositories.js';
import { AppError } from '../utils/errors.js';

function parseIdParam(rawId: unknown): string {
  return tournamentIdParamSchema.parse({ id: rawId }).id;
}

export function createTournamentsRouter(tournaments: TournamentRepository): Router {
  const router = Router();

  router.get('/', (req, res, next) => {
    try {
      const query = tournamentListQuerySchema.parse(req.query);
      const response = tournaments.listFiltered(query);
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  });

  router.post('/', (req, res, next) => {
    try {
      const payload = createTournamentInputSchema.parse(req.body);
      const created = tournaments.create(payload);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id);
      const found = tournaments.findById(id);
      if (!found) {
        throw new AppError(404, 'TOURNAMENT_NOT_FOUND', `Tournament not found: ${id}`);
      }
      res.status(200).json(found);
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id);
      const payload = updateTournamentInputSchema.parse(req.body);
      const updated = tournaments.update(id, payload);
      if (!updated) {
        throw new AppError(404, 'TOURNAMENT_NOT_FOUND', `Tournament not found: ${id}`);
      }
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id/status', (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id);
      const payload = updateTournamentStatusInputSchema.parse(req.body);
      const updated = tournaments.updateStatus(id, payload.status);
      if (!updated) {
        throw new AppError(404, 'TOURNAMENT_NOT_FOUND', `Tournament not found: ${id}`);
      }
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id/archive', (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id);
      const archived = tournaments.archive(id);
      if (!archived) {
        throw new AppError(404, 'TOURNAMENT_NOT_FOUND', `Tournament not found: ${id}`);
      }
      res.status(200).json(archived);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
