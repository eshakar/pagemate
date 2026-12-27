import { Logger } from '@nestjs/common';
import { UsersService } from '../src/users/users.service';
import { startTestApp, type TestApp } from './test-app';

describe('Errors', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await startTestApp();
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(() => t.stop());

  it('logs an unexpected error, but does not show it', async () => {
    const asha = await t.signUp();
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    jest
      .spyOn(t.app.get(UsersService, { strict: false }), 'findById')
      .mockRejectedValue(new Error('secret database detail'));

    const res = await asha.get('/auth/me').expect(500);
    expect(res.body).toMatchObject({
      statusCode: 500,
      message: 'Something went wrong. Try again.',
    });
    expect(res.text).not.toContain('secret');
    expect(log).toHaveBeenCalledWith('GET /auth/me failed', expect.stringContaining('secret'));
  });

  it('answers in the same form for unknown paths, bad JSON and bodies that are too large', async () => {
    const post = (body: string) =>
      t.browser().post('/auth/login').set('Content-Type', 'application/json').send(body);
    const answers = [
      [await t.browser().get('/nothing-here'), 404],
      [await post('{"email":'), 400],
      [await post(JSON.stringify({ email: 'x'.repeat(200_000) })), 413],
    ] as const;
    for (const [res, statusCode] of answers) {
      expect(res.status).toBe(statusCode);
      expect(res.body).toMatchObject({ statusCode, message: expect.any(String) as string });
    }
  });
});
