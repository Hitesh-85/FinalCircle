import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import { createOrgSchema, addOrgMemberSchema } from './organizations.schemas.js';
import {
  createOrgController,
  getOrgController,
  getMyOrgsController,
  addOrgMemberController,
  removeOrgMemberController,
} from './organizations.controller.js';

export const organizationsRouter = Router();

organizationsRouter.post(
  '/',
  requireAuth,
  validate({ body: createOrgSchema }),
  createOrgController,
);
organizationsRouter.get('/my', requireAuth, getMyOrgsController);
organizationsRouter.get('/:id', getOrgController);
organizationsRouter.post(
  '/:id/members',
  requireAuth,
  validate({ body: addOrgMemberSchema }),
  addOrgMemberController,
);
organizationsRouter.delete('/:id/members/:memberId', requireAuth, removeOrgMemberController);
