import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../config/env.validation';
import { GeminiSpeechService } from './gemini-speech.service';

const service = (key = 'test-key') =>
  new GeminiSpeechService({ get: () => key } as unknown as ConfigService<
    EnvironmentVariables,
    true
  >);

const answer = (content: object[]) =>
  Response.json({ status: 'completed', steps: [{ type: 'model_output', content }] });

describe('GeminiSpeechService', () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');

  beforeEach(() => {
    fetchMock.mockReset();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });
  afterAll(() => jest.restoreAllMocks());

  it('returns the audio and does not let Google store the text', async () => {
    const data = Buffer.from('RIFF').toString('base64');
    fetchMock.mockResolvedValueOnce(answer([{ type: 'audio', data }]));
    expect((await service().speak('안녕하세요')).toString()).toBe('RIFF');

    const body = JSON.parse(fetchMock.mock.calls[0][1]?.body as string) as object;
    expect(body).toMatchObject({ response_format: { type: 'audio' }, store: false });
  });

  it('is unavailable without audio in the answer, and without a key', async () => {
    fetchMock.mockResolvedValueOnce(answer([{ type: 'text', text: 'Sorry' }]));
    await expect(service().speak('Hello')).rejects.toThrow(ServiceUnavailableException);
    await expect(service('').speak('Hello')).rejects.toThrow('not set up');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
