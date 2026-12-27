import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../config/env.validation';
import { callGemini } from './gemini-client';
import { LlmBlockedError, LlmProvider, type LlmRequest } from './llm-provider';

/** Includes the thinking, so it is far above the length of an answer. */
const MAX_OUTPUT_TOKENS = 4096;

/** https://ai.google.dev/gemini-api/docs/text-generation */
@Injectable()
export class GeminiProvider extends LlmProvider {
  private readonly logger = new Logger(GeminiProvider.name);
  private readonly apiKey?: string;
  private readonly model: string;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    super();
    this.apiKey = config.get('GEMINI_API_KEY', { infer: true });
    this.model = config.get('GEMINI_MODEL', { infer: true });
    if (!this.apiKey) this.logger.warn('GEMINI_API_KEY is not set, so the AI companion is off');
  }

  async generate({ instructions, input }: LlmRequest): Promise<string> {
    if (!this.apiKey) throw new ServiceUnavailableException('The AI companion is not set up yet');

    try {
      const parts = await callGemini(this.apiKey, {
        model: this.model,
        system_instruction: instructions,
        input,
        generation_config: { thinking_level: 'low', max_output_tokens: MAX_OUTPUT_TOKENS },
      });
      const text = parts
        .map((part) => (part.type === 'text' ? part.text : ''))
        .join('')
        .trim();
      if (!text) throw new Error('no usable text');
      return text;
    } catch (error) {
      if (error instanceof LlmBlockedError) throw error;
      this.logger.warn(`Gemini request failed: ${String(error)}`);
      throw new ServiceUnavailableException('The AI companion is busy. Try again in a minute.');
    }
  }
}
