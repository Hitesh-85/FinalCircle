import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import {
  createTournamentSchema,
  updateTournamentSchema,
  queryTournamentSchema,
} from './tournaments.schemas.js';
import {
  createTournamentController,
  getTournamentsController,
  getTournamentBySlugController,
  updateTournamentController,
  publishTournamentController,
} from './tournaments.controller.js';

export const tournamentsRouter = Router();

tournamentsRouter.post(
  '/',
  requireAuth,
  validate({ body: createTournamentSchema }),
  createTournamentController,
);
tournamentsRouter.get('/', validate({ query: queryTournamentSchema }), getTournamentsController);
tournamentsRouter.get('/:slug', getTournamentBySlugController);
tournamentsRouter.patch(
  '/:id',
  requireAuth,
  validate({ body: updateTournamentSchema }),
  updateTournamentController,
);
tournamentsRouter.post('/:id/publish', requireAuth, publishTournamentController);
