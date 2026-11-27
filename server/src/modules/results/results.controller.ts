import type { Request, Response, NextFunction } from 'express';
import { resultsService } from './results.service.js';
import { submitResultsSchema } from './results.schemas.js';
import { AppError } from '../../middleware/errorHandler.js';

export async function submitMatchResultsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    let parsedResults = req.body.results;
    if (typeof parsedResults === 'string') {
      try {
        parsedResults = JSON.parse(parsedResults);
      } catch {
        throw new AppError('Invalid JSON format for results field', 400);
      }
    }

    const validated = submitResultsSchema.parse({ results: parsedResults });

    const result = await resultsService.submitMatchResults(
      req.params.id as string,
      req.user!.id,
      validated.results,
      req.file,
    );

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function editMatchResultController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await resultsService.editMatchResult(
      req.params.id as string,
      req.user!.id,
      req.body,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getTournamentScoreboardController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await resultsService.getTournamentScoreboard(req.params.id as string);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
