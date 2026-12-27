import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { vi } from 'vitest';
import { Providers } from '@/components/providers';

/** Renders with the same providers as the app. */
export const renderApp = (ui: ReactNode) => render(<Providers>{ui}</Providers>);

/** Answers requests from a list like `{ 'GET /auth/me': () => Response.json(user) }`. */
export function mockApi(routes: Record<string, () => Response | Promise<Response>>) {
  const requests: { route: string; body: unknown }[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    const route = `${init?.method ?? 'GET'} ${String(url).replace('/api', '')}`;
    requests.push({ route, body: init?.body ? JSON.parse(init.body as string) : undefined });
    if (!routes[route]) throw new Error(`No answer for ${route}`);
    return routes[route]();
  });
  return requests;
}
