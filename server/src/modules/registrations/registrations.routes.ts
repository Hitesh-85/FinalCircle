import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import {
  registerTournamentSchema,
  updateRegistrationStatusSchema,
} from './registrations.schemas.js';
import {
  registerTeamController,
  updateRegistrationStatusController,
  getTournamentRegistrationsController,
} from './registrations.controller.js';

export const registrationsRouter = Router({ mergeParams: true });

// Mounted under /tournaments/:tournamentId/registrations
registrationsRouter.post(
  '/',
  requireAuth,
  validate({ body: registerTournamentSchema }),
  registerTeamController,
);
registrationsRouter.get('/', getTournamentRegistrationsController);

// Single registration status update
export const singleRegistrationRouter = Router();
singleRegistrationRouter.patch(
  '/:id/status',
  requireAuth,
  validate({ body: updateRegistrationStatusSchema }),
  updateRegistrationStatusController,
);
