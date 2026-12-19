import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { AuthController } from './modules/auth/auth.controller';
import { createAuthRouter } from './modules/auth/auth.routes';
import type { AuthService } from './modules/auth/auth.service';
import { createAuthenticate } from './modules/auth/authenticate.middleware';
import type { TokenService } from './modules/auth/token.service';
import { OrderController } from './modules/orders/order.controller';
import { createOrderRouter } from './modules/orders/order.routes';
import type { OrderService } from './modules/orders/order.service';
import type { AppConfig } from './shared/config';
import { errorHandler } from './shared/http/error-handler';
import { notFoundHandler } from './shared/http/not-found';

/** Everything the HTTP layer needs, passed in rather than imported (dependency inversion). */
export interface AppDependencies {
  config: AppConfig;
  authService: AuthService;
  tokenService: TokenService;
  orderService: OrderService;
}

const MAX_JSON_BODY = '10kb';

/**
 * Builds the Express application without starting a server, so tests can drive it in-process
 * with Supertest and server.ts can decide how and where to listen.
 */
export function createApp(deps: AppDependencies): Express {
  const app = express();
  const authenticate = createAuthenticate(deps.tokenService);

  app.use(helmet());
  app.use(cors({ origin: deps.config.corsOrigins }));
  app.use(express.json({ limit: MAX_JSON_BODY }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use(
    '/api/auth',
    createAuthRouter({ controller: new AuthController(deps.authService), authenticate }),
  );
  app.use(
    '/api/orders',
    createOrderRouter({ controller: new OrderController(deps.orderService), authenticate }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
