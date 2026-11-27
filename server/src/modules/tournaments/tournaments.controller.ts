import type { Request, Response, NextFunction } from 'express';
import { tournamentsService } from './tournaments.service.js';

export async function createTournamentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await tournamentsService.createTournament(req.user!.id, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getTournamentsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await tournamentsService.getTournaments(
      req.query as unknown as Parameters<typeof tournamentsService.getTournaments>[0],
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getTournamentBySlugController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const inviteCode = req.query.inviteCode as string | undefined;
    const result = await tournamentsService.getTournamentBySlug(
      req.params.slug as string,
      inviteCode,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateTournamentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await tournamentsService.updateTournament(
      req.params.id as string,
      req.user!.id,
      req.body,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function publishTournamentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await tournamentsService.publishTournament(
      req.params.id as string,
      req.user!.id,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
