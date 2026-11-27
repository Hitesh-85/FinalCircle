import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { registerSchema, loginSchema, refreshSchema } from './auth.schemas.js';
import {
  registerController,
  loginController,
  refreshController,
  meController,
  logoutController,
} from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/register', authLimiter, validate({ body: registerSchema }), registerController);
authRouter.post('/login', authLimiter, validate({ body: loginSchema }), loginController);
authRouter.post('/refresh', validate({ body: refreshSchema }), refreshController);
authRouter.post('/logout', logoutController);
authRouter.get('/me', requireAuth, meController);
