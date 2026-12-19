import type { RequestHandler } from 'express';
import type { Role } from '@sudu/shared';
import { ForbiddenError } from '../../shared/errors/app-errors';
import { currentUser } from './authenticate.middleware';

/** Allows the request through only for the listed roles; everyone else gets 403. */
export function requireRole(...allowed: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!allowed.includes(currentUser(req).role)) throw new ForbiddenError();
    next();
  };
}
