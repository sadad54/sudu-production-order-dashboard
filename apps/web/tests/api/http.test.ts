import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createHttpClient } from '../../src/api/http';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

let fetchMock: ReturnType<typeof vi.fn>;
let token: string | null;
const onUnauthorized = vi.fn();
const client = () =>
  createHttpClient({ baseUrl: 'https://api.test', getToken: () => token, onUnauthorized });

beforeEach(() => {
  token = 't';
  fetchMock = vi.fn().mockResolvedValue(json(200, { ok: true }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  onUnauthorized.mockReset();
});

const lastRequest = () => {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit];
  return { url, init, headers: new Headers(init.headers) };
};

describe('createHttpClient', () => {
  it('sends the bearer token and parses the JSON response', async () => {
    expect(await client().get('/api/orders')).toEqual({ ok: true });
    expect(lastRequest().headers.get('Authorization')).toBe('Bearer t');
  });

  it('sends no Authorization header when signed out', async () => {
    token = null;
    await client().get('/api/health');
    expect(lastRequest().headers.has('Authorization')).toBe(false);
  });

  it('serialises query values and skips undefined or empty ones', async () => {
    await client().get('/api/orders', {
      page: 2,
      status: 'In Progress',
      search: '',
      sortBy: undefined,
    });
    expect(lastRequest().url).toBe('https://api.test/api/orders?page=2&status=In+Progress');
  });

  it('sends JSON bodies with the right method and content type', async () => {
    await client().patch('/api/orders/3', { status: 'Completed' });
    const { init, headers } = lastRequest();
    expect(init.method).toBe('PATCH');
    expect(init.body).toBe('{"status":"Completed"}');
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it('turns an error response into an ApiError with its code and field details', async () => {
    fetchMock.mockResolvedValue(
      json(400, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details: [{ field: 'quantity', message: 'Enter a whole number of at least 1' }],
        },
      }),
    );
    const error = await client()
      .post('/api/orders', {})
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      details: [{ field: 'quantity', message: 'Enter a whole number of at least 1' }],
    });
  });

  it('calls onUnauthorized on 401 when a token was sent (expired session)', async () => {
    fetchMock.mockResolvedValue(json(401, { error: { code: 'UNAUTHENTICATED', message: 'x' } }));
    await expect(client().get('/api/orders')).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not call onUnauthorized for a failed sign-in (no token sent)', async () => {
    token = null;
    fetchMock.mockResolvedValue(json(401, { error: { code: 'UNAUTHENTICATED', message: 'x' } }));
    await expect(client().post('/api/auth/login', {})).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('reports an unreachable server as NETWORK_ERROR with status 0', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(client().get('/api/orders')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    });
  });

  it.each([502, 503, 504])(
    'treats a %i page from a proxy as an unreachable server, not a vague failure',
    async (status) => {
      fetchMock.mockResolvedValue(new Response('<html>Bad Gateway</html>', { status }));
      await expect(client().get('/api/orders')).rejects.toMatchObject({
        status,
        code: 'NETWORK_ERROR',
        message: expect.stringContaining("Can't reach the server"),
      });
    },
  );

  it('copes with any other error response that is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html>oops</html>', { status: 500 }));
    await expect(client().get('/api/orders')).rejects.toMatchObject({
      status: 500,
      code: 'INTERNAL_ERROR',
    });
  });
});
