import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { AppError } from './errorHandler.js';
import type { UserRole } from '@prisma/client';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface JwtPayload {
  userId: string;
  role: UserRole;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError('Authentication required. Missing Bearer token.', 401));
    return;
  }

  const token = authHeader.substring(7);
  const secret = process.env.JWT_SECRET ?? 'change-me-to-a-long-random-secret';

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        displayName: true,
        role: true,
        isBanned: true,
      },
    });

    if (!user) {
      next(new AppError('User not found or account deleted', 401));
      return;
    }

    if (user.isBanned) {
      next(new AppError('Your account has been suspended by an administrator', 403));
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
    };

    next();
  } catch {
    next(new AppError('Invalid or expired authentication token', 401));
  }
}

/**
 * Optional authentication: populates req.user if a valid token is present,
 * but allows unauthenticated visitors to proceed.
 */
export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.substring(7);
  const secret = process.env.JWT_SECRET ?? 'change-me-to-a-long-random-secret';

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, displayName: true, role: true, isBanned: true },
    });

    if (user && !user.isBanned) {
      req.user = {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      };
    }
  } catch {
    // Ignore invalid token in optionalAuth
  }
  next();
}
