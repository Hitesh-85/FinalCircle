import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import { createTeamSchema, updateTeamSchema, addMemberSchema } from './teams.schemas.js';
import {
  createTeamController,
  getTeamController,
  getMyTeamsController,
  updateTeamController,
  addMemberController,
  removeMemberController,
} from './teams.controller.js';

export const teamsRouter = Router();

teamsRouter.post('/', requireAuth, validate({ body: createTeamSchema }), createTeamController);
teamsRouter.get('/my', requireAuth, getMyTeamsController);
teamsRouter.get('/:id', getTeamController);
teamsRouter.patch('/:id', requireAuth, validate({ body: updateTeamSchema }), updateTeamController);
teamsRouter.post(
  '/:id/members',
  requireAuth,
  validate({ body: addMemberSchema }),
  addMemberController,
);
teamsRouter.delete('/:id/members/:memberId', requireAuth, removeMemberController);
