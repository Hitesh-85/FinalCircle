import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import { createReportSchema } from './reports.schemas.js';
import { submitReportController } from './reports.controller.js';

export const reportsRouter = Router();

reportsRouter.post(
  '/',
  requireAuth,
  validate({ body: createReportSchema }),
  submitReportController,
);
