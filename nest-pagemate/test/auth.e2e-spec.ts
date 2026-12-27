import { JwtService } from '@nestjs/jwt';
import { getConnectionToken } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import type request from 'supertest';
import { asha, startTestApp, type TestApp } from './test-app';

describe('Auth', () => {
  let t: TestApp;
  let browser: TestApp['browser'];

  beforeAll(async () => {
    t = await startTestApp();
    browser = t.browser;
  });
  beforeEach(() => t.wipe());
  afterAll(() => t?.stop());

  /** The raw value of a cookie from a response, to replay it by hand. */
  function cookie(res: request.Response, name: string) {
    const cookies = (res.headers['set-cookie'] ?? []) as unknown as string[];
    return cookies.find((value) => value.startsWith(`${name}=`))?.split(';')[0] ?? '';
  }

  describe('register', () => {
    it('creates the user, logs them in and never returns the password hash', async () => {
      const agent = browser();
      const res = await agent
        .post('/auth/register')
        .send({ ...asha, email: ' Asha@Example.com ', timezone: 'Asia/Kolkata' })
        .expect(201);

      expect(res.body).toEqual({
        id: expect.any(String) as string,
        name: 'Asha',
        email: 'asha@example.com',
        preferredLanguage: 'en',
        dailyGoalMinutes: 10,
        yearlyBookGoal: null,
        timezone: 'Asia/Kolkata',
        createdAt: expect.any(String) as string,
      });
      for (const header of res.headers['set-cookie'] as unknown as string[]) {
        expect(header).toMatch(/HttpOnly/);
        expect(header).toMatch(/SameSite=Lax/);
      }
      await agent.get('/auth/me').expect(200);
    });

    it('rejects an email that is already used', async () => {
      await t.signUp();
      await browser().post('/auth/register').send(asha).expect(409);
    });

    it('lets only one of two simultaneous sign-ups win', async () => {
      const attempts = [1, 2].map(() => browser().post('/auth/register').send(asha));
      const statuses = (await Promise.all(attempts)).map((res) => res.status);
      expect(statuses.sort()).toEqual([201, 409]);
    });

    it.each([
      ['a bad email', { email: 'nope' }],
      ['a short password', { password: 'short' }],
      ['a password over 72 bytes', { password: 'प'.repeat(25) }],
      ['a blank name', { name: '   ' }],
      ['an unknown timezone', { timezone: 'Mars/Olympus' }],
      ['an unknown field', { role: 'admin' }],
    ])('rejects %s', (_name, override) =>
      browser()
        .post('/auth/register')
        .send({ ...asha, ...override })
        .expect(400),
    );
  });

  describe('login', () => {
    it('logs in with the right password, whatever the email casing', async () => {
      await t.signUp();
      const agent = browser();
      await agent
        .post('/auth/login')
        .send({ email: 'ASHA@example.com', password: asha.password })
        .expect(200);
      await agent.get('/auth/me').expect(200);
    });

    it('gives the same answer for a wrong password and an unknown email', async () => {
      await t.signUp();
      const wrong = { ...asha, name: undefined, password: 'wrong password' };
      const first = await browser().post('/auth/login').send(wrong).expect(401);
      const second = await browser()
        .post('/auth/login')
        .send({ ...wrong, email: 'nobody@example.com' })
        .expect(401);
      expect(first.body).toEqual(second.body);
    });

    it('rejects a query object instead of a password', () =>
      browser()
        .post('/auth/login')
        .send({ email: asha.email, password: { $ne: null } })
        .expect(400));

    describe('limit', () => {
      const logIn = (password: string, email = asha.email) =>
        browser().post('/auth/login').send({ email, password });
      const guess = async (times: number) => {
        const results = await Promise.all(Array.from({ length: times }, () => logIn('wrong')));
        return results.map((res) => res.status);
      };

      it('blocks even the right password after 10 attempts, until the window ends', async () => {
        await t.signUp();
        await t.signUp({ email: 'ravi@example.com' });

        const statuses = await guess(12);
        expect(statuses.filter((status) => status === 401)).toHaveLength(10);
        expect(statuses.filter((status) => status === 429)).toHaveLength(2);
        await logIn(asha.password).expect(429);
        await logIn(asha.password, 'ravi@example.com').expect(200);

        await t.app
          .get<Connection>(getConnectionToken())
          .model('LoginAttempts')
          .updateOne({ _id: asha.email }, { expiresAt: new Date(Date.now() - 1000) });
        await logIn(asha.password).expect(200);
      });

      it('starts again after a successful login', async () => {
        await t.signUp();
        await guess(9);
        await logIn(asha.password).expect(200);
        expect(await guess(10)).not.toContain(429);
      });

      it('treats an unknown email the same way', async () => {
        const statuses = await guess(11);
        expect(statuses.filter((status) => status === 429)).toHaveLength(1);
      });
    });
  });

  describe('protected routes', () => {
    it('need a login', async () => {
      await browser().get('/auth/me').expect(401);
      await browser().patch('/users/me').send({ dailyGoalMinutes: 20 }).expect(401);
    });

    it('reject a refresh token used as an access token, and an expired access token', async () => {
      const res = await browser().post('/auth/register').send(asha).expect(201);
      const refreshToken = cookie(res, 'refresh_token').split('=')[1];
      const expired = await t.app
        .get(JwtService)
        .signAsync({ sub: 'x' }, { secret: process.env.JWT_ACCESS_SECRET, expiresIn: -1 });

      for (const token of [refreshToken, expired]) {
        await browser().get('/auth/me').set('Cookie', `access_token=${token}`).expect(401);
      }
    });
  });

  describe('refresh and logout', () => {
    it('gives a working access token for a valid refresh token', async () => {
      const login = await browser().post('/auth/register').send(asha).expect(201);
      const res = await browser()
        .post('/auth/refresh')
        .set('Cookie', cookie(login, 'refresh_token'))
        .expect(204);
      await browser().get('/auth/me').set('Cookie', cookie(res, 'access_token')).expect(200);
    });

    it('returns 401 and clears the cookies without a valid refresh token', async () => {
      const res = await browser()
        .post('/auth/refresh')
        .set('Cookie', 'refresh_token=forged')
        .expect(401);
      expect(cookie(res, 'refresh_token')).toBe('refresh_token=');
    });

    it('logout ends this session for good, but not the one on another device', async () => {
      const agent = browser();
      const login = await agent.post('/auth/register').send(asha).expect(201);
      const otherDevice = browser();
      await otherDevice
        .post('/auth/login')
        .send({ email: asha.email, password: asha.password })
        .expect(200);

      await agent.post('/auth/logout').expect(204);

      await agent.get('/auth/me').expect(401);
      await browser()
        .post('/auth/refresh')
        .set('Cookie', cookie(login, 'refresh_token'))
        .expect(401);
      await otherDevice.post('/auth/refresh').expect(204);
    });

    it('logout works without a session', () => browser().post('/auth/logout').expect(204));
  });

  describe('PATCH /users/me', () => {
    it('saves the onboarding choices', async () => {
      const agent = await t.signUp();
      const choices = { preferredLanguage: 'bn', dailyGoalMinutes: 15, yearlyBookGoal: 12 };
      await agent.patch('/users/me').send(choices).expect(200);
      const res = await agent.get('/auth/me').expect(200);
      expect(res.body).toMatchObject(choices);
    });

    it.each([
      ['an unsupported language', { preferredLanguage: 'xx' }],
      ['zero minutes', { dailyGoalMinutes: 0 }],
      ['a null goal', { yearlyBookGoal: null }],
      ['a field that is not editable', { email: 'new@example.com' }],
    ])('rejects %s', async (_name, change) => {
      const agent = await t.signUp();
      await agent.patch('/users/me').send(change).expect(400);
    });
  });
});
