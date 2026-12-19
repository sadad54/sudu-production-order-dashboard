import type { Request, Response } from 'express';
import { loginBodySchema } from '@sudu/shared';
import { parseOrThrow } from '../../shared/http/parse-or-throw';
import { currentUser } from './authenticate.middleware';
import type { AuthService } from './auth.service';

/** Translates HTTP to service calls and back: validation in, JSON out, no business logic. */
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  login = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.auth.login(parseOrThrow(loginBodySchema, req.body)));
  };

  me = async (req: Request, res: Response): Promise<void> => {
    res.json({ user: await this.auth.getUser(currentUser(req).id) });
  };
}
