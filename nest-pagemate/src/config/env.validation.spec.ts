import { validateEnv } from './env.validation';

const valid = {
  MONGODB_URI: 'mongodb://localhost:27017/pagemate',
  WEB_ORIGIN: 'http://localhost:3000',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('validateEnv', () => {
  it('applies defaults and converts PORT to a number', () => {
    expect(validateEnv(valid)).toMatchObject({ NODE_ENV: 'development', PORT: 4000 });
    expect(validateEnv({ ...valid, PORT: '5000' }).PORT).toBe(5000);
  });

  it.each([
    ['missing MONGODB_URI', { MONGODB_URI: undefined }, /MONGODB_URI/],
    ['non-Mongo URI', { MONGODB_URI: 'postgres://localhost' }, /MONGODB_URI/],
    ['trailing slash on WEB_ORIGIN', { WEB_ORIGIN: 'http://localhost:3000/' }, /WEB_ORIGIN/],
    ['short JWT secret', { JWT_ACCESS_SECRET: 'short' }, /JWT_ACCESS_SECRET/],
    ['identical JWT secrets', { JWT_REFRESH_SECRET: 'a'.repeat(32) }, /must be different/],
    ['unknown LLM_PROVIDER', { LLM_PROVIDER: 'oracle' }, /LLM_PROVIDER/],
    ['non-numeric PORT', { PORT: 'abc' }, /PORT/],
  ])('rejects %s', (_name, override, message) => {
    expect(() => validateEnv({ ...valid, ...override })).toThrow(message);
  });
});
