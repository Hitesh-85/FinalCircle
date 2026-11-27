import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import { createCommentarySchema, updateAnnouncementSchema } from './commentary.schemas.js';
import {
  postCommentaryController,
  getMatchCommentaryController,
  updateAnnouncementController,
} from './commentary.controller.js';

export const matchCommentaryRouter = Router();
matchCommentaryRouter.post(
  '/:id/commentary',
  requireAuth,
  validate({ body: createCommentarySchema }),
  postCommentaryController,
);
matchCommentaryRouter.get('/:id/commentary', getMatchCommentaryController);

export const tournamentAnnouncementRouter = Router();
tournamentAnnouncementRouter.put(
  '/:id/announcement',
  requireAuth,
  validate({ body: updateAnnouncementSchema }),
  updateAnnouncementController,
);
