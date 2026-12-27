import { Module, type Type } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type EnvironmentVariables, LlmVendor } from '../config/env.validation';
import { GeminiProvider } from './gemini.provider';
import { LlmProvider } from './llm-provider';

type Config = ConfigService<EnvironmentVariables, true>;

const PROVIDERS: Record<LlmVendor, Type<LlmProvider>> = {
  [LlmVendor.Gemini]: GeminiProvider,
};

@Module({
  providers: [
    {
      provide: LlmProvider,
      inject: [ConfigService],
      useFactory: (config: Config) =>
        new PROVIDERS[config.get('LLM_PROVIDER', { infer: true })](config),
    },
  ],
  exports: [LlmProvider],
})
export class LlmModule {}
