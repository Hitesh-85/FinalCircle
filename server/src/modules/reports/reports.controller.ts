import type { Request, Response, NextFunction } from 'express';
import { reportsService } from './reports.service.js';

export async function submitReportController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await reportsService.submitReport(req.user!.id, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}
