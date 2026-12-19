import type { AuthenticatedUser } from '../modules/auth/token.service';

declare global {
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware once the bearer token has been verified. */
      user?: AuthenticatedUser;
    }
  }
}

export {};
