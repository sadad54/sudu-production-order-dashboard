import type { ApiErrorBody, ApiErrorCode, FieldError } from '@sudu/shared';

/** The API's own error codes, plus one for when the server could not be reached at all. */
export type ClientErrorCode = ApiErrorCode | 'NETWORK_ERROR';

/** Every failed request becomes one of these, so the UI handles errors in a single way. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ClientErrorCode,
    message: string,
    readonly details: FieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type QueryParams = Record<string, string | number | undefined>;

export interface HttpClient {
  get<T>(path: string, query?: QueryParams): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
  patch<T>(path: string, body: unknown): Promise<T>;
}

export interface HttpClientOptions {
  /** '' in development (Vite proxies /api); the API's origin in production. */
  baseUrl: string;
  getToken: () => string | null;
  /** Called when a signed-in request is rejected with 401, i.e. the session has ended. */
  onUnauthorized: () => void;
}

const NETWORK_MESSAGE = "Can't reach the server. Check your connection and try again.";
const UNEXPECTED_MESSAGE = 'Something went wrong. Please try again.';
/** What a proxy (Vite in development, the host's rewrite in production) answers when the API is down. */
const GATEWAY_STATUSES = new Set([502, 503, 504]);

function buildUrl(baseUrl: string, path: string, query: QueryParams = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const search = params.toString();
  return `${baseUrl}${path}${search ? `?${search}` : ''}`;
}

function isApiErrorBody(body: unknown): body is ApiErrorBody {
  const error = (body as Partial<ApiErrorBody> | null)?.error;
  return typeof error?.code === 'string' && typeof error.message === 'string';
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null; // e.g. an HTML error page from a proxy
  }
}

/** A thin fetch wrapper: base URL, bearer token, JSON in and out, typed errors. */
export function createHttpClient({
  baseUrl,
  getToken,
  onUnauthorized,
}: HttpClientOptions): HttpClient {
  async function request<T>(
    method: string,
    path: string,
    options: { query?: QueryParams; body?: unknown } = {},
  ): Promise<T> {
    const token = getToken();
    const headers = new Headers({ Accept: 'application/json' });
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (options.body !== undefined) headers.set('Content-Type', 'application/json');

    let response: Response;
    try {
      response = await fetch(buildUrl(baseUrl, path, options.query), {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      });
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR', NETWORK_MESSAGE);
    }

    const payload = await readJson(response);
    if (response.ok) return payload as T;

    // Only a request that carried a token can mean "your session ended"; a failed sign-in can't.
    if (response.status === 401 && token) onUnauthorized();

    if (isApiErrorBody(payload)) {
      const { code, message, details } = payload.error;
      throw new ApiError(response.status, code, message, details ?? []);
    }
    if (GATEWAY_STATUSES.has(response.status)) {
      throw new ApiError(response.status, 'NETWORK_ERROR', NETWORK_MESSAGE);
    }
    throw new ApiError(response.status, 'INTERNAL_ERROR', UNEXPECTED_MESSAGE);
  }

  return {
    get: (path, query) => request('GET', path, { query }),
    post: (path, body) => request('POST', path, { body }),
    patch: (path, body) => request('PATCH', path, { body }),
  };
}
