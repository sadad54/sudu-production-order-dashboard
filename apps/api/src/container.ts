import type Database from 'better-sqlite3';
import type { AppDependencies } from './app';
import { AuthService } from './modules/auth/auth.service';
import { createBcryptHasher, type PasswordHasher } from './modules/auth/password-hasher';
import { SqliteUserRepository } from './modules/auth/sqlite-user.repository';
import { createJwtTokenService } from './modules/auth/token.service';
import { OrderService } from './modules/orders/order.service';
import { SqliteOrderRepository } from './modules/orders/sqlite-order.repository';
import type { Clock } from './shared/clock';
import type { AppConfig } from './shared/config';

/**
 * Composition root: the only place that knows which concrete classes implement which
 * interfaces. Swapping SQLite for PostgreSQL means changing the two repository lines here.
 */
export function buildContainer(
  config: AppConfig,
  db: Database.Database,
  clock: Clock,
  hasher: PasswordHasher = createBcryptHasher(),
): AppDependencies {
  const tokenService = createJwtTokenService(config.jwtSecret, config.jwtExpiresInSeconds);

  return {
    config,
    tokenService,
    authService: new AuthService(new SqliteUserRepository(db), hasher, tokenService),
    orderService: new OrderService(new SqliteOrderRepository(db), clock),
  };
}
