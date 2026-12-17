import { loadConfig } from '../../src/shared/config';

const STRONG_SECRET = 's'.repeat(32);

describe('loadConfig', () => {
  it('applies development defaults to an empty environment', () => {
    expect(loadConfig({})).toEqual({
      nodeEnv: 'development',
      port: 3000,
      databasePath: './data/dev.db',
      jwtSecret: 'dev-only-insecure-secret',
      jwtExpiresInSeconds: 28_800,
      corsOrigins: ['http://localhost:5173'],
    });
  });

  it('reads and converts every variable', () => {
    expect(
      loadConfig({
        NODE_ENV: 'production',
        PORT: '8080',
        DATABASE_PATH: '/var/data/orders.db',
        JWT_SECRET: STRONG_SECRET,
        JWT_EXPIRES_IN_SECONDS: '3600',
        CORS_ORIGINS: 'https://a.example, https://b.example',
      }),
    ).toEqual({
      nodeEnv: 'production',
      port: 8080,
      databasePath: '/var/data/orders.db',
      jwtSecret: STRONG_SECRET,
      jwtExpiresInSeconds: 3600,
      corsOrigins: ['https://a.example', 'https://b.example'],
    });
  });

  it('refuses to start in production without a JWT secret', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
  });

  it('refuses a production JWT secret shorter than 32 characters', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('uses the insecure fallback secret only outside production', () => {
    expect(loadConfig({ NODE_ENV: 'test' }).jwtSecret).toBe('dev-only-insecure-secret');
  });

  it.each([
    ['PORT', { PORT: 'abc' }],
    ['PORT', { PORT: '70000' }],
    ['NODE_ENV', { NODE_ENV: 'staging' }],
    ['JWT_EXPIRES_IN_SECONDS', { JWT_EXPIRES_IN_SECONDS: '0' }],
  ])('names the invalid variable %s in the error', (name, env) => {
    expect(() => loadConfig(env)).toThrow(name);
  });
});
