import bcrypt from 'bcryptjs';

/** Hashing behind an interface, so tests can use a cheaper cost and the algorithm can change. */
export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
}

/** bcrypt cost factor: about 2^10 rounds, a sensible balance of security and login latency. */
export const DEFAULT_BCRYPT_ROUNDS = 10;

export function createBcryptHasher(rounds = DEFAULT_BCRYPT_ROUNDS): PasswordHasher {
  return {
    hash: (plain) => bcrypt.hash(plain, rounds),
    verify: (plain, hash) => bcrypt.compare(plain, hash),
  };
}
