import express, { type RequestHandler } from 'express';
import request from 'supertest';
import type { UserDto } from '@sudu/shared';
import { requireRole } from '../../../src/modules/auth/require-role.middleware';
import { errorHandler } from '../../../src/shared/http/error-handler';

/** A throwaway app: pretends authentication already ran, then applies the role check. */
function appWithUser(user: UserDto | undefined) {
  const fakeAuthenticate: RequestHandler = (req, _res, next) => {
    req.user = user;
    next();
  };
  const app = express();
  app.get('/managers-only', fakeAuthenticate, requireRole('manager'), (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe('requireRole', () => {
  it('lets a user with an allowed role through', async () => {
    const res = await request(appWithUser({ id: 1, username: 'm', role: 'manager' })).get(
      '/managers-only',
    );
    expect(res.status).toBe(200);
  });

  it('answers 403 FORBIDDEN to a signed-in viewer', async () => {
    const res = await request(appWithUser({ id: 2, username: 'v', role: 'viewer' })).get(
      '/managers-only',
    );
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('answers 401 if authentication has not run (wiring mistake fails closed)', async () => {
    const res = await request(appWithUser(undefined)).get('/managers-only');
    expect(res.status).toBe(401);
  });
});
