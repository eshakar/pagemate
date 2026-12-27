import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../config/env.validation';
import { SarvamService } from './sarvam.service';

const service = (key = 'test-key') =>
  new SarvamService({ get: () => key } as unknown as ConfigService<EnvironmentVariables, true>);

describe('SarvamService', () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  const bodies = () =>
    fetchMock.mock.calls.map(
      ([, init]) => JSON.parse(init?.body as string) as Record<string, string>,
    );

  beforeEach(() => {
    fetchMock.mockReset();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });
  afterAll(() => jest.restoreAllMocks());

  it('translates from English', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ translated_text: 'नमस्ते' }));
    await expect(service().translate('Hello', 'hi')).resolves.toBe('नमस्ते');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.sarvam.ai/translate');
    expect(init?.headers).toMatchObject({ 'api-subscription-key': 'test-key' });
    expect(bodies()[0]).toMatchObject({
      input: 'Hello',
      source_language_code: 'en-IN',
      target_language_code: 'hi-IN',
    });
  });

  it('speaks long text in parts and joins the audio in order', async () => {
    fetchMock.mockImplementation((_url, init) => {
      const { text } = JSON.parse(init?.body as string) as { text: string };
      return Promise.resolve(Response.json({ audios: [Buffer.from(text[0]).toString('base64')] }));
    });
    const sentence = (letter: string) => `${letter.repeat(1500)}.`;
    const text = [sentence('a'), sentence('b'), sentence('c')].join(' ');

    const audio = await service().speak(text, 'bn');
    expect(audio.toString()).toBe('abc');
    expect(bodies().every((body) => body.text.length <= 2500)).toBe(true);
    expect(bodies()[0]).toMatchObject({ language_code: 'bn-IN', output_audio_codec: 'mp3' });
  });

  it('is unavailable when Sarvam refuses', async () => {
    const error = { error: { code: 'insufficient_quota_error', message: 'No credits' } };
    fetchMock.mockResolvedValueOnce(Response.json(error, { status: 402 }));
    await expect(service().translate('Hello', 'hi')).rejects.toThrow(ServiceUnavailableException);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('is unavailable without a key, and calls nobody', async () => {
    await expect(service('').speak('Hello', 'en')).rejects.toThrow('not set up');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
