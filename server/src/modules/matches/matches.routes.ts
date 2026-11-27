import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import {
  createMatchSchema,
  updateMatchStatusSchema,
  setRoomCredentialsSchema,
} from './matches.schemas.js';
import {
  createMatchController,
  updateMatchStatusController,
  setRoomCredentialsController,
  getRoomCredentialsController,
} from './matches.controller.js';

export const tournamentMatchesRouter = Router({ mergeParams: true });
// Mounted at /tournaments/:tournamentId/matches
tournamentMatchesRouter.post(
  '/',
  requireAuth,
  validate({ body: createMatchSchema }),
  createMatchController,
);

export const singleMatchRouter = Router();
// Mounted at /matches
singleMatchRouter.patch(
  '/:id/status',
  requireAuth,
  validate({ body: updateMatchStatusSchema }),
  updateMatchStatusController,
);
singleMatchRouter.put(
  '/:id/room',
  requireAuth,
  validate({ body: setRoomCredentialsSchema }),
  setRoomCredentialsController,
);
singleMatchRouter.get('/:id/room', requireAuth, getRoomCredentialsController);
