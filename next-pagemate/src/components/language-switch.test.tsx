import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi, renderApp } from '@/test/render';
import { LanguageSwitch } from './language-switch';

const user = { id: '1', preferredLanguage: 'en' };

const select = () => screen.findByLabelText<HTMLSelectElement>('Recap language');

describe('LanguageSwitch', () => {
  it('saves the language and then tells its parent', async () => {
    const requests = mockApi({
      'GET /auth/me': () => Response.json(user),
      'PATCH /users/me': () => Response.json({ ...user, preferredLanguage: 'ko' }),
    });
    const onChange = vi.fn();
    renderApp(<LanguageSwitch onChange={onChange} />);
    expect((await select()).value).toBe('en');

    await userEvent.selectOptions(await select(), '한국어 · Korean');
    await waitFor(() => expect(onChange).toHaveBeenCalledOnce());
    expect((await select()).value).toBe('ko');
    expect(requests.at(-1)?.body).toMatchObject({ preferredLanguage: 'ko' });
  });

  it('goes back to the saved language and says why when saving fails', async () => {
    mockApi({
      'GET /auth/me': () => Response.json(user),
      'PATCH /users/me': () => Response.json({ message: 'Try later' }, { status: 503 }),
    });
    const onChange = vi.fn();
    renderApp(<LanguageSwitch onChange={onChange} />);

    await userEvent.selectOptions(await select(), 'fr');
    await screen.findByText('Try later');
    expect((await select()).value).toBe('en');
    expect(onChange).not.toHaveBeenCalled();
  });
});
