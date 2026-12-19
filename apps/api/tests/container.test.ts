import { buildContainer } from '../src/container';
import { AuthService } from '../src/modules/auth/auth.service';
import { OrderService } from '../src/modules/orders/order.service';
import { createFixedClock } from '../src/shared/clock';
import { loadConfig } from '../src/shared/config';
import { createTestDatabase } from './helpers/test-db';

describe('buildContainer', () => {
  it('wires every service the app needs from config, a database and a clock', () => {
    const config = loadConfig({ NODE_ENV: 'test' });
    const deps = buildContainer(
      config,
      createTestDatabase(),
      createFixedClock('2026-12-18T09:00:00.000Z'),
    );

    expect(deps.config).toBe(config);
    expect(deps.authService).toBeInstanceOf(AuthService);
    expect(deps.orderService).toBeInstanceOf(OrderService);
    expect(typeof deps.tokenService.sign).toBe('function');
  });
});
