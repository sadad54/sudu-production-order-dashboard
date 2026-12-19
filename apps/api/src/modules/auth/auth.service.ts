import type { LoginInput, LoginResponse, UserDto } from '@sudu/shared';
import { UnauthenticatedError } from '../../shared/errors/app-errors';
import type { PasswordHasher } from './password-hasher';
import type { TokenService } from './token.service';
import type { UserRecord, UserRepository } from './user.repository';

const INVALID_CREDENTIALS = 'Invalid username or password';

/*
 * A real bcrypt hash (cost 10) of a throwaway password. When the username does not exist we
 * still compare against it, so a failed login takes about the same time either way and response
 * timing cannot be used to discover which usernames exist.
 */
const TIMING_SAFE_DUMMY_HASH = '$2b$10$yw7vshzkJwHTGVUqqk4agOnkzTTnrmMmRRFmqDvQSIjeh1zIuhQeW';

const toUserDto = (user: UserRecord): UserDto => ({
  id: user.id,
  username: user.username,
  role: user.role,
});

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async login({ username, password }: LoginInput): Promise<LoginResponse> {
    const user = await this.users.findByUsername(username);
    const passwordMatches = await this.hasher.verify(
      password,
      user?.passwordHash ?? TIMING_SAFE_DUMMY_HASH,
    );
    // One message for both cases, so the response never reveals whether the username exists.
    if (!user || !passwordMatches) throw new UnauthenticatedError(INVALID_CREDENTIALS);

    const dto = toUserDto(user);
    return { ...this.tokens.sign(dto), user: dto };
  }

  /** The current state of a signed-in user (their role may have changed since sign-in). */
  async getUser(id: number): Promise<UserDto> {
    const user = await this.users.findById(id);
    if (!user) throw new UnauthenticatedError('Session expired or invalid');
    return toUserDto(user);
  }
}
