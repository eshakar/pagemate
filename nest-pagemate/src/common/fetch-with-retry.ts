import { setTimeout as sleep } from 'node:timers/promises';

const RETRY_DELAY_MS = 1000;

/** Tries a second time when the server is overloaded. The timeout covers both attempts. */
export async function fetchWithRetry(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const signal = AbortSignal.timeout(timeoutMs);
  const response = await fetch(url, { ...init, signal });
  if (response.status !== 429 && response.status < 500) return response;
  await sleep(RETRY_DELAY_MS, undefined, { signal });
  return fetch(url, { ...init, signal });
}
