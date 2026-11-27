import type { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service.js';

export async function registerController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.register(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.login(req.body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function refreshController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.refresh(req.body.refreshToken);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function meController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.getMe(req.user!.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function logoutController(_req: Request, res: Response): Promise<void> {
  // Stateless JWT logout: client discards tokens
  res.status(200).json({ message: 'Logged out successfully' });
}
