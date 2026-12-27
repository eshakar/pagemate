import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { fetchWithRetry } from '../common/fetch-with-retry';
import type { EnvironmentVariables } from '../config/env.validation';
import type { Language } from '../users/user.schema';
import { splitText } from './split-text';

const API = 'https://api.sarvam.ai';
const TIMEOUT_MS = 25_000;

// Limits: https://docs.sarvam.ai/api-reference/text/translate-text
// and https://docs.sarvam.ai/api-reference/text-to-speech/convert
const TRANSLATE_MODEL = 'sarvam-translate:v1';
const TRANSLATE_MAX_CHARS = 2000;
const SPEECH_MODEL = 'bulbul:v4-flash';
const SPEECH_MAX_CHARS = 2500;

/** Sarvam's code for Odia differs from the standard one, "or". */
const codeOf = (language: Language) => `${language === 'or' ? 'od' : language}-IN`;

/** Listen to all voices: https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices */
const VOICES: Partial<Record<Language, string>> = {
  en: 'shubh_en_narration_gentle',
  bn: 'roopa_bn_conversational',
  gu: 'pooja_gu_conversational',
  hi: 'roopa_hi_narration',
  kn: 'chaitra_kn_narration',
  ml: 'anagha_ml_companion',
  mr: 'neha_mr_narration',
  or: 'debasish_or_narration',
  pa: 'harpreet_pa_narration',
  ta: 'meenakshi_ta_narration',
  te: 'lavanya_te_narration',
};

export const sarvamSpeaks = (language: Language) => language in VOICES;

/** Translation and speech for Indian languages by Sarvam AI. */
@Injectable()
export class SarvamService {
  private readonly logger = new Logger(SarvamService.name);
  private readonly apiKey?: string;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    this.apiKey = config.get('SARVAM_API_KEY', { infer: true });
    if (!this.apiKey) {
      this.logger.warn(
        'SARVAM_API_KEY is not set, so there are no Indian languages and most audio is off',
      );
    }
  }

  /** From English to an Indian language. */
  async translate(text: string, language: Language): Promise<string> {
    const parts = await Promise.all(
      splitText(text, TRANSLATE_MAX_CHARS).map((input) =>
        this.post<{ translated_text: string }>('/translate', {
          input,
          model: TRANSLATE_MODEL,
          source_language_code: codeOf('en'),
          target_language_code: codeOf(language),
        }),
      ),
    );
    return parts.map((part) => part.translated_text).join(' ');
  }

  /** Returns an MP3. Only for languages that `sarvamSpeaks`. */
  async speak(text: string, language: Language): Promise<Buffer> {
    const parts = await Promise.all(
      splitText(text, SPEECH_MAX_CHARS).map((part) =>
        this.post<{ audios: string[] }>('/text-to-speech', {
          text: part,
          model: SPEECH_MODEL,
          language_code: codeOf(language),
          speaker: VOICES[language],
          output_audio_codec: 'mp3',
        }),
      ),
    );
    // MP3 is a series of independent frames, so files can be joined end to end.
    return Buffer.concat(parts.flatMap((part) => part.audios.map((a) => Buffer.from(a, 'base64'))));
  }

  private async post<T>(path: string, body: object): Promise<T> {
    if (!this.apiKey) {
      throw new ServiceUnavailableException('Indian languages and audio are not set up yet');
    }
    try {
      const response = await fetchWithRetry(
        `${API}${path}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'api-subscription-key': this.apiKey },
          body: JSON.stringify(body),
        },
        TIMEOUT_MS,
      );
      if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
      return (await response.json()) as T;
    } catch (error) {
      this.logger.warn(`Sarvam ${path} failed: ${String(error)}`);
      throw new ServiceUnavailableException(
        'Translation and audio are busy. Try again in a minute.',
      );
    }
  }
}
