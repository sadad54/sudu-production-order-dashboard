import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { ROLES, type UserDto } from '@sudu/shared';
import { UnauthenticatedError } from '../../shared/errors/app-errors';

/** Who made a request, as proven by a verified token. */
export type AuthenticatedUser = UserDto;

export interface TokenService {
  sign(user: UserDto): { token: string; expiresIn: number };
  /** Throws UnauthenticatedError for any token that is invalid, tampered with or expired. */
  verify(token: string): AuthenticatedUser;
}

const ALGORITHM = 'HS256';
const SESSION_INVALID = 'Session expired or invalid';

/** A token's claims are checked like any other untrusted input. */
const claimsSchema = z.object({
  sub: z.string().regex(/^[1-9]\d*$/),
  username: z.string().min(1),
  role: z.enum(ROLES),
});

export function createJwtTokenService(secret: string, expiresInSeconds: number): TokenService {
  return {
    sign(user) {
      const token = jwt.sign({ username: user.username, role: user.role }, secret, {
        algorithm: ALGORITHM,
        subject: String(user.id),
        expiresIn: expiresInSeconds,
      });
      return { token, expiresIn: expiresInSeconds };
    },

    verify(token) {
      let payload: unknown;
      try {
        // Pinning the algorithm blocks "alg: none" and algorithm-confusion attacks.
        payload = jwt.verify(token, secret, { algorithms: [ALGORITHM] });
      } catch {
        throw new UnauthenticatedError(SESSION_INVALID);
      }
      const claims = claimsSchema.safeParse(payload);
      if (!claims.success) throw new UnauthenticatedError(SESSION_INVALID);

      return {
        id: Number(claims.data.sub),
        username: claims.data.username,
        role: claims.data.role,
      };
    },
  };
}
