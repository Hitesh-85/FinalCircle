import type { Request, Response, NextFunction } from 'express';
import { commentaryService } from './commentary.service.js';

export async function postCommentaryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await commentaryService.postCommentary(
      req.params.id as string,
      req.user!.id,
      req.body.text,
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getMatchCommentaryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 50);
    const result = await commentaryService.getMatchCommentary(req.params.id as string, page, limit);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateAnnouncementController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await commentaryService.setPinnedAnnouncement(
      req.params.id as string,
      req.user!.id,
      req.body.announcement,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
