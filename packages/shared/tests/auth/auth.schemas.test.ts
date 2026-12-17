import { ROLES, VALIDATION_MESSAGES, loginBodySchema } from '../../src';

describe('ROLES', () => {
  it('defines a manager and a read-only viewer', () => {
    expect(ROLES).toEqual(['manager', 'viewer']);
  });
});

describe('loginBodySchema', () => {
  it('accepts credentials and trims the username', () => {
    expect(loginBodySchema.parse({ username: '  manager ', password: 'Manager#2026' })).toEqual({
      username: 'manager',
      password: 'Manager#2026',
    });
  });

  it('does not trim the password (spaces may be part of it)', () => {
    expect(loginBodySchema.parse({ username: 'a', password: ' pass ' }).password).toBe(' pass ');
  });

  it.each([undefined, '', '   '])('rejects username %p', (username) => {
    const result = loginBodySchema.safeParse({ username, password: 'x' });
    expect(result.error?.issues[0]).toMatchObject({
      path: ['username'],
      message: VALIDATION_MESSAGES.usernameRequired,
    });
  });

  it.each([undefined, ''])('rejects password %p', (password) => {
    const result = loginBodySchema.safeParse({ username: 'manager', password });
    expect(result.error?.issues[0]).toMatchObject({
      path: ['password'],
      message: VALIDATION_MESSAGES.passwordRequired,
    });
  });

  it('rejects over-long input', () => {
    expect(loginBodySchema.safeParse({ username: 'u'.repeat(51), password: 'x' }).success).toBe(
      false,
    );
    expect(loginBodySchema.safeParse({ username: 'u', password: 'p'.repeat(201) }).success).toBe(
      false,
    );
  });

  it('rejects unknown fields', () => {
    expect(
      loginBodySchema.safeParse({ username: 'u', password: 'p', role: 'manager' }).success,
    ).toBe(false);
  });
});
