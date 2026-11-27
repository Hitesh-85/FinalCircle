import type { Request, Response, NextFunction } from 'express';
import { adminService } from './admin.service.js';

export async function getVerificationQueueController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await adminService.getVerificationQueue();
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function verifyOrganizationController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await adminService.verifyOrganization(
      req.params.id as string,
      req.user!.id,
      req.body.status,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getReportsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const status = req.query.status as Parameters<typeof adminService.getReportsQueue>[0];
    const result = await adminService.getReportsQueue(status);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function resolveReportController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await adminService.resolveReport(
      req.params.id as string,
      req.user!.id,
      req.body.status,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function banUserController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await adminService.setUserBanStatus(
      req.params.id as string,
      req.user!.id,
      req.body.isBanned,
      req.body.reason,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function removeTournamentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await adminService.removeTournament(
      req.params.id as string,
      req.user!.id,
      req.body.reason,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
