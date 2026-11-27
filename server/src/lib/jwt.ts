import jwt from 'jsonwebtoken';
import type { UserRole } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET ?? 'change-me-to-a-long-random-secret';
const JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET ?? 'change-me-to-another-long-random-secret';

export interface TokenPayload {
  userId: string;
  role: UserRole;
  email?: string;
}

export function signAccessToken(
  payload: TokenPayload,
  expiresIn: jwt.SignOptions['expiresIn'] = '15m',
): string {
  return jwt.sign({ userId: payload.userId, role: payload.role }, JWT_SECRET, {
    expiresIn,
  });
}

export function signRefreshToken(
  payload: TokenPayload,
  expiresIn: jwt.SignOptions['expiresIn'] = '7d',
): string {
  return jwt.sign({ userId: payload.userId, role: payload.role }, JWT_REFRESH_SECRET, {
    expiresIn,
  });
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
}
