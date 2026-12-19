import { AuthService } from '../../../src/modules/auth/auth.service';
import { createBcryptHasher } from '../../../src/modules/auth/password-hasher';
import { SqliteUserRepository } from '../../../src/modules/auth/sqlite-user.repository';
import { createJwtTokenService } from '../../../src/modules/auth/token.service';
import { UnauthenticatedError } from '../../../src/shared/errors/app-errors';
import { createTestDatabase } from '../../helpers/test-db';

const FAST_ROUNDS = 4;
const INVALID_CREDENTIALS = 'Invalid username or password';

async function setup() {
  const users = new SqliteUserRepository(createTestDatabase());
  const hasher = createBcryptHasher(FAST_ROUNDS);
  const tokens = createJwtTokenService('test-secret-that-is-long-enough-for-hs256', 3600);
  const manager = await users.upsert({
    username: 'manager',
    passwordHash: await hasher.hash('Manager#2026'),
    role: 'manager',
  });
  return { service: new AuthService(users, hasher, tokens), hasher, tokens, manager };
}

describe('AuthService.login', () => {
  it('returns a token and the user for correct credentials', async () => {
    const { service, tokens, manager } = await setup();

    const result = await service.login({ username: 'manager', password: 'Manager#2026' });

    expect(result.user).toEqual({ id: manager.id, username: 'manager', role: 'manager' });
    expect(result.expiresIn).toBe(3600);
    expect(tokens.verify(result.token)).toEqual(result.user);
  });

  it('rejects a wrong password with the generic message', async () => {
    const { service } = await setup();
    await expect(service.login({ username: 'manager', password: 'wrong' })).rejects.toThrow(
      new UnauthenticatedError(INVALID_CREDENTIALS),
    );
  });

  it('rejects an unknown username with the very same message', async () => {
    const { service } = await setup();
    await expect(service.login({ username: 'nobody', password: 'Manager#2026' })).rejects.toThrow(
      new UnauthenticatedError(INVALID_CREDENTIALS),
    );
  });

  it('still runs a password check for an unknown username, so timing does not reveal it', async () => {
    const { service, hasher } = await setup();
    const verify = jest.spyOn(hasher, 'verify');

    await expect(service.login({ username: 'nobody', password: 'x' })).rejects.toThrow();

    expect(verify).toHaveBeenCalledTimes(1);
  });
});

describe('AuthService.getUser', () => {
  it('returns the current user without the password hash', async () => {
    const { service, manager } = await setup();
    expect(await service.getUser(manager.id)).toEqual({
      id: manager.id,
      username: 'manager',
      role: 'manager',
    });
  });

  it('treats a token for a user that no longer exists as an invalid session', async () => {
    const { service } = await setup();
    await expect(service.getUser(999)).rejects.toThrow(UnauthenticatedError);
  });
});
