import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../config/env.validation';
import { GeminiProvider } from './gemini.provider';
import { LlmBlockedError } from './llm-provider';

const request = { instructions: 'Be kind.', input: 'Hello' };

function provider(env: Partial<EnvironmentVariables> = { GEMINI_API_KEY: 'test-key' }) {
  const values: Partial<EnvironmentVariables> = { GEMINI_MODEL: 'some-model', ...env };
  const config = { get: (key: keyof EnvironmentVariables) => values[key] };
  return new GeminiProvider(config as unknown as ConfigService<EnvironmentVariables, true>);
}

const answer = (text: string, status = 'completed') =>
  Response.json({
    status,
    steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text }] }],
  });
const failure = (status: number, code: string) =>
  Response.json({ error: { code, message: 'details' } }, { status });

describe('GeminiProvider', () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');

  beforeEach(() => {
    fetchMock.mockReset();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });
  afterAll(() => jest.restoreAllMocks());

  it('keeps the instructions apart from the input and returns the text', async () => {
    fetchMock.mockResolvedValueOnce(answer(' Hi there. '));
    await expect(provider().generate(request)).resolves.toBe('Hi there.');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/interactions');
    expect(init?.headers).toMatchObject({ 'x-goog-api-key': 'test-key' });
    expect(JSON.parse(init?.body as string)).toMatchObject({
      model: 'some-model',
      system_instruction: 'Be kind.',
      input: 'Hello',
      store: false,
    });
  });

  it('tries again once when Gemini is overloaded', async () => {
    fetchMock.mockResolvedValueOnce(failure(503, 'service_unavailable'));
    fetchMock.mockResolvedValueOnce(answer('Hi'));
    await expect(provider().generate(request)).resolves.toBe('Hi');
  });

  it('reports a refusal', async () => {
    fetchMock.mockResolvedValueOnce(failure(400, 'safety'));
    await expect(provider().generate(request)).rejects.toThrow(LlmBlockedError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a wrong key', () => failure(401, 'authentication')],
    ['an answer that was cut off', () => answer('Half a sent', 'incomplete')],
    ['an empty answer', () => answer('')],
  ])('is unavailable after %s', async (_name, response) => {
    fetchMock.mockResolvedValueOnce(response());
    await expect(provider().generate(request)).rejects.toThrow(ServiceUnavailableException);
  });

  it('logs why a key was rejected', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn');
    const body = [{ error: { code: 400, message: 'API key not valid.' } }];
    fetchMock.mockResolvedValueOnce(Response.json(body, { status: 400 }));
    await expect(provider().generate(request)).rejects.toThrow(ServiceUnavailableException);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('API key not valid.'));
  });

  it('is unavailable without a key, and calls nobody', async () => {
    const off = provider({ GEMINI_API_KEY: '' });
    await expect(off.generate(request)).rejects.toThrow('not set up');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
