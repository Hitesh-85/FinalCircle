import type { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { AppError } from './errorHandler.js';

export function requireRole(allowedRole: UserRole) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required', 401));
      return;
    }

    if (req.user.role !== allowedRole) {
      next(new AppError(`Access forbidden. Requires ${allowedRole} role.`, 403));
      return;
    }

    next();
  };
}
