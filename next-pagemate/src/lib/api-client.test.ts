import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '@/test/render';
import { api } from './api-client';
import { loadPage } from './load-page';

vi.mock('./load-page', () => ({ loadPage: vi.fn() }));

const expired = () => Response.json({ message: 'Unauthorized' }, { status: 401 });

describe('api', () => {
  beforeEach(() => vi.mocked(loadPage).mockClear());

  it('renews an expired login once for requests that fail together, then tries again', async () => {
    let isExpired = true;
    const requests = mockApi({
      'GET /books': () => (isExpired ? expired() : Response.json(['Emma'])),
      'POST /auth/refresh': () => {
        isExpired = false;
        return new Response(null, { status: 204 });
      },
    });

    await expect(Promise.all([api('/books'), api('/books')])).resolves.toEqual([
      ['Emma'],
      ['Emma'],
    ]);
    expect(requests.filter(({ route }) => route === 'POST /auth/refresh')).toHaveLength(1);
    expect(loadPage).not.toHaveBeenCalled();
  });

  it('goes to the login page when the login is over', async () => {
    mockApi({ 'GET /books': expired, 'POST /auth/refresh': expired });
    await expect(api('/books')).rejects.toMatchObject({ status: 401 });
    expect(loadPage).toHaveBeenCalledWith('/login');
  });

  it('shows readable messages when the server or the connection fails', async () => {
    mockApi({
      'GET /broken': () => new Response('Internal Server Error', { status: 500 }),
      'GET /offline': () => Promise.reject(new TypeError('Failed to fetch')),
    });
    await expect(api('/broken')).rejects.toThrow('Something went wrong. Try again.');
    await expect(api('/offline')).rejects.toThrow('Check your connection');
  });
});
