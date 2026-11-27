import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import { upload } from '../../lib/storage.js';
import { editResultSchema } from './results.schemas.js';
import {
  submitMatchResultsController,
  editMatchResultController,
  getTournamentScoreboardController,
} from './results.controller.js';

export const resultsRouter = Router();

// POST /matches/:id/results (screenshot uploaded via Multer field "proof")
resultsRouter.post(
  '/:id/results',
  requireAuth,
  upload.single('proof'),
  submitMatchResultsController,
);

// PATCH /results/:id
resultsRouter.patch(
  '/results/:id',
  requireAuth,
  validate({ body: editResultSchema }),
  editMatchResultController,
);

// GET /tournaments/:id/scoreboard
export const scoreboardRouter = Router();
scoreboardRouter.get('/:id/scoreboard', getTournamentScoreboardController);
