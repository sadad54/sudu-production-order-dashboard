import type { UserDto } from '@sudu/shared';
import { createJwtTokenService } from '../../../src/modules/auth/token.service';
import { UnauthenticatedError } from '../../../src/shared/errors/app-errors';

const SECRET = 'test-secret-that-is-long-enough-for-hs256';
const user: UserDto = { id: 7, username: 'manager', role: 'manager' };

describe('JWT token service', () => {
  const tokens = createJwtTokenService(SECRET, 60);

  it('signs a token that verifies back to the same user', () => {
    const { token, expiresIn } = tokens.sign(user);
    expect(expiresIn).toBe(60);
    expect(tokens.verify(token)).toEqual(user);
  });

  it('rejects a tampered token', () => {
    const { token } = tokens.sign(user);
    const [header, , signature] = token.split('.');
    const forgedPayload = Buffer.from(
      JSON.stringify({ sub: '7', username: 'manager', role: 'manager', exp: 9_999_999_999 }),
    ).toString('base64url');
    expect(() => tokens.verify(`${header}.${forgedPayload}.${signature}`)).toThrow(
      new UnauthenticatedError('Session expired or invalid'),
    );
  });

  it('rejects a token signed with a different secret', () => {
    const { token } = createJwtTokenService('another-secret-that-is-long-enough', 60).sign(user);
    expect(() => tokens.verify(token)).toThrow(UnauthenticatedError);
  });

  it('rejects an expired token', () => {
    const { token } = createJwtTokenService(SECRET, -1).sign(user);
    expect(() => tokens.verify(token)).toThrow('Session expired or invalid');
  });

  it('rejects text that is not a token at all', () => {
    expect(() => tokens.verify('garbage')).toThrow(UnauthenticatedError);
  });
});
