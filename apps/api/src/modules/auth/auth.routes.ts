import { Router, type RequestHandler } from 'express';
import type { AuthController } from './auth.controller';

export function createAuthRouter(deps: {
  controller: AuthController;
  authenticate: RequestHandler;
}): Router {
  const router = Router();
  router.post('/login', deps.controller.login);
  router.get('/me', deps.authenticate, deps.controller.me);
  return router;
}
