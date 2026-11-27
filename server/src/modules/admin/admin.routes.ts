import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/roles.js';
import { UserRole } from '@prisma/client';
import {
  resolveReportSchema,
  banUserSchema,
  removeTournamentSchema,
  verifyOrgSchema,
} from './admin.schemas.js';
import {
  getVerificationQueueController,
  verifyOrganizationController,
  getReportsController,
  resolveReportController,
  banUserController,
  removeTournamentController,
} from './admin.controller.js';

export const adminRouter = Router();

// Protect all admin endpoints with requireAuth + requireRole(ADMIN)
adminRouter.use(requireAuth, requireRole(UserRole.ADMIN));

adminRouter.get('/organizations/queue', getVerificationQueueController);
adminRouter.patch(
  '/organizations/:id',
  validate({ body: verifyOrgSchema }),
  verifyOrganizationController,
);

adminRouter.get('/reports', getReportsController);
adminRouter.patch('/reports/:id', validate({ body: resolveReportSchema }), resolveReportController);

adminRouter.patch('/users/:id/ban', validate({ body: banUserSchema }), banUserController);
adminRouter.patch(
  '/tournaments/:id',
  validate({ body: removeTournamentSchema }),
  removeTournamentController,
);
