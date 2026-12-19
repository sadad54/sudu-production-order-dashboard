import request from 'supertest';
import { createTestApp, TEST_USERS } from '../../helpers/test-app';

describe('POST /api/auth/login', () => {
  it('returns 200 with a token and the user', async () => {
    const { app } = await createTestApp();

    const res = await request(app).post('/api/auth/login').send(TEST_USERS.manager);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      token: expect.any(String),
      expiresIn: expect.any(Number),
      user: { username: TEST_USERS.manager.username, role: 'manager' },
    });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('answers 401 with a generic message for a wrong password', async () => {
    const { app } = await createTestApp();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: TEST_USERS.manager.username, password: 'wrong' });
    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({
      code: 'UNAUTHENTICATED',
      message: 'Invalid username or password',
    });
  });

  it('answers 400 naming the field when the password is missing', async () => {
    const { app } = await createTestApp();
    const res = await request(app).post('/api/auth/login').send({ username: 'manager' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe('password');
  });
});

describe('GET /api/auth/me', () => {
  it('answers 401 without an Authorization header', async () => {
    const { app } = await createTestApp();
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('answers 401 to a malformed bearer token', async () => {
    const { app } = await createTestApp();
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage');
    expect(res.status).toBe(401);
  });

  it('answers 401 when the scheme is not Bearer', async () => {
    const { app, managerToken } = await createTestApp();
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Basic ${managerToken}`);
    expect(res.status).toBe(401);
  });

  it('returns the signed-in user for a valid token', async () => {
    const { app, viewerToken } = await createTestApp();
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: { id: expect.any(Number), username: TEST_USERS.viewer.username, role: 'viewer' },
    });
  });
});
