import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { logger } from './lib/logger.js';
import { UPLOAD_ROOT } from './lib/storage.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimit.js';

// Route imports
import { authRouter } from './modules/auth/auth.routes.js';
import { teamsRouter } from './modules/teams/teams.routes.js';
import { organizationsRouter } from './modules/organizations/organizations.routes.js';
import { tournamentsRouter } from './modules/tournaments/tournaments.routes.js';
import {
  registrationsRouter,
  singleRegistrationRouter,
} from './modules/registrations/registrations.routes.js';
import { tournamentMatchesRouter, singleMatchRouter } from './modules/matches/matches.routes.js';
import { resultsRouter, scoreboardRouter } from './modules/results/results.routes.js';
import {
  matchCommentaryRouter,
  tournamentAnnouncementRouter,
} from './modules/commentary/commentary.routes.js';
import { reportsRouter } from './modules/reports/reports.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';

/**
 * Parses comma-separated CLIENT_URL origins and strips trailing slashes
 * so CORS matches both single origins and multi-origin production deployments.
 */
export function parseAllowedOrigins(rawUrl?: string): string[] {
  const value = rawUrl ?? 'http://localhost:5173';
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function createApp() {
  const app = express();
  const allowedOrigins = parseAllowedOrigins(process.env.CLIENT_URL);

  // Required behind Vercel, Render, or Railway reverse proxies for accurate rate-limiting IP detection
  app.set('trust proxy', 1);

  // Security headers & CORS
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allows frontend to load uploaded screenshots & banners
    }),
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.includes(normalized) || allowedOrigins.includes('*')) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    }),
  );

  // Pino HTTP request logging
  app.use(
    pinoHttp({
      logger,
      autoLogging: process.env.NODE_ENV !== 'test',
    }),
  );

  app.use(express.json());
  app.use(apiLimiter);

  // Serve static uploads
  app.use('/uploads', express.static(UPLOAD_ROOT));

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'finalcircle-server',
      timestamp: new Date().toISOString(),
    });
  });

  // Mount API modules
  app.use('/auth', authRouter);
  app.use('/teams', teamsRouter);
  app.use('/organizations', organizationsRouter);
  app.use('/tournaments', tournamentsRouter);
  app.use('/tournaments/:tournamentId/registrations', registrationsRouter);
  app.use('/tournaments/:tournamentId/matches', tournamentMatchesRouter);
  app.use('/tournaments', scoreboardRouter);
  app.use('/tournaments', tournamentAnnouncementRouter);
  app.use('/registrations', singleRegistrationRouter);
  app.use('/matches', singleMatchRouter);
  app.use('/matches', resultsRouter);
  app.use('/matches', matchCommentaryRouter);
  app.use('/reports', reportsRouter);
  app.use('/admin', adminRouter);

  // Central Error Handler
  app.use(errorHandler);

  return app;
}
