import type { Request, Response, NextFunction } from 'express';
import { registrationsService } from './registrations.service.js';

export async function registerTeamController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await registrationsService.registerTeam(
      req.params.tournamentId as string,
      req.user!.id,
      req.body,
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateRegistrationStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await registrationsService.updateRegistrationStatus(
      req.params.id as string,
      req.user!.id,
      req.body,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getTournamentRegistrationsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await registrationsService.getTournamentRegistrations(
      req.params.tournamentId as string,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
