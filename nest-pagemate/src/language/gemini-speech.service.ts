import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../config/env.validation';
import { callGemini } from '../llm/gemini-client';

// Languages, voices and limits: https://ai.google.dev/gemini-api/docs/speech-generation
const MODEL = 'gemini-3.8-flash-lite-tts';
const VOICE = 'Sulafat';
const STYLE = 'calm and warm, like reading a story aloud';

/** Speech for the languages that Sarvam does not speak. The model recognises the language. */
@Injectable()
export class GeminiSpeechService {
  private readonly logger = new Logger(GeminiSpeechService.name);
  private readonly apiKey?: string;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    this.apiKey = config.get('GEMINI_API_KEY', { infer: true });
  }

  /** Returns a WAV. shortcut: about 3 MB a minute, compress it when storage gets tight. */
  async speak(text: string): Promise<Buffer> {
    if (!this.apiKey) throw new ServiceUnavailableException('Audio is not set up yet');

    try {
      const annotations = [{ type: 'speech_metadata', style: STYLE }];
      const parts = await callGemini(this.apiKey, {
        model: MODEL,
        input: [{ type: 'user_input', content: [{ type: 'text', text, annotations }] }],
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: VOICE }] },
      });
      const data = parts.find((part) => part.type === 'audio')?.data;
      if (!data) throw new Error('no audio');
      return Buffer.from(data, 'base64');
    } catch (error) {
      this.logger.warn(`Gemini speech failed: ${String(error)}`);
      throw new ServiceUnavailableException(
        'This audio isn’t available right now. Try again later.',
      );
    }
  }
}
