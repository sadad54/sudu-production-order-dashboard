import { Router, type RequestHandler } from 'express';
import { requireRole } from '../auth/require-role.middleware';
import type { OrderController } from './order.controller';

/** Every order route needs a signed-in user; changes are for managers only (viewers get 403). */
export function createOrderRouter(deps: {
  controller: OrderController;
  authenticate: RequestHandler;
}): Router {
  const { controller, authenticate } = deps;
  const managersOnly = requireRole('manager');

  const router = Router();
  router.use(authenticate);
  router.get('/', controller.list);
  router.post('/', managersOnly, controller.create);
  router.patch('/:id', managersOnly, controller.updateStatus);
  return router;
}
