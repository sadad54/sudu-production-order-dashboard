import type { Request, RequestHandler } from 'express';
import { UnauthenticatedError } from '../../shared/errors/app-errors';
import type { AuthenticatedUser, TokenService } from './token.service';

const BEARER_PREFIX = /^Bearer (\S+)$/;

/** Verifies the "Authorization: Bearer <token>" header and records who is calling on req.user. */
export function createAuthenticate(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const token = BEARER_PREFIX.exec(req.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthenticatedError();

    req.user = tokens.verify(token);
    next();
  };
}

/**
 * The caller of a route behind authenticate. Throwing (rather than asserting non-null) means a
 * route accidentally mounted without authenticate fails closed with a 401.
 */
export function currentUser(req: Request): AuthenticatedUser {
  if (!req.user) throw new UnauthenticatedError();
  return req.user;
}
