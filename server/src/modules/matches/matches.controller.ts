import type { Request, Response, NextFunction } from 'express';
import { matchesService } from './matches.service.js';

export async function createMatchController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await matchesService.createMatch(
      req.params.tournamentId as string,
      req.user!.id,
      req.body,
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateMatchStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await matchesService.updateMatchStatus(
      req.params.id as string,
      req.user!.id,
      req.body,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function setRoomCredentialsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await matchesService.setRoomCredentials(
      req.params.id as string,
      req.user!.id,
      req.body,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getRoomCredentialsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await matchesService.getRoomCredentials(req.params.id as string, req.user!.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
