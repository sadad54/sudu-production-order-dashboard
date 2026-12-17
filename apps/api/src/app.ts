import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { AppConfig } from './shared/config';
import { errorHandler } from './shared/http/error-handler';
import { notFoundHandler } from './shared/http/not-found';

/** Everything the HTTP layer needs, passed in rather than imported (dependency inversion). */
export interface AppDependencies {
  config: AppConfig;
}

const MAX_JSON_BODY = '10kb';

/**
 * Builds the Express application without starting a server, so tests can drive it in-process
 * with Supertest and server.ts can decide how and where to listen.
 */
export function createApp({ config }: AppDependencies): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json({ limit: MAX_JSON_BODY }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
