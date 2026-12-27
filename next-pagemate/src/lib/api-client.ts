import { loadPage } from './load-page';

/** The API answered with a non-2xx status. `body` is the parsed response, if any. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(messageFrom(body) ?? 'Something went wrong. Try again.');
    this.name = 'ApiError';
  }
}

type ApiRequest = Omit<RequestInit, 'body'> & { body?: unknown };

/** A 401 from these means "wrong password" or "no session", not "access token expired". */
const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/logout'];

/**
 * Typed fetch wrapper that speaks JSON both ways, except that audio arrives as a Blob. When the
 * short-lived access token has expired it gets a new one and retries once. If the session is
 * over, it goes to /login.
 */
export async function api<T>(path: string, request: ApiRequest = {}): Promise<T> {
  let response = await send(path, request);

  if (response.status === 401 && !NO_REFRESH.includes(path)) {
    const refreshStatus = await refreshSession();
    if (refreshStatus === 401) loadPage('/login');
    else if (refreshStatus < 300) response = await send(path, request);
  }

  const data = await readBody(response);

  if (!response.ok) throw new ApiError(response.status, data);
  return data as T;
}

function readBody(response: Response): Promise<unknown> | undefined {
  const type = response.headers.get('content-type');
  if (type?.includes('application/json')) return response.json();
  if (type?.startsWith('audio/')) return response.blob();
}

function send(path: string, { body, headers, ...init }: ApiRequest): Promise<Response> {
  const requestHeaders = new Headers(headers);
  if (body !== undefined) requestHeaders.set('Content-Type', 'application/json');

  return fetch(`/api${path}`, {
    ...init,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch((error: unknown) => {
    // fetch only throws a TypeError when no answer came. A cancelled request throws another error.
    if (!(error instanceof TypeError)) throw error;
    throw new Error('We couldn’t reach PageMate. Check your connection.', { cause: error });
  });
}

let refreshing: Promise<number> | undefined;

/** Requests that fail together share one refresh call. */
function refreshSession(): Promise<number> {
  refreshing ??= send('/auth/refresh', { method: 'POST' })
    .then((response) => response.status)
    .finally(() => (refreshing = undefined));
  return refreshing;
}

function messageFrom(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null || !('message' in body)) return undefined;
  const { message } = body;
  if (Array.isArray(message)) return message.join('. ');
  return typeof message === 'string' ? message : undefined;
}
