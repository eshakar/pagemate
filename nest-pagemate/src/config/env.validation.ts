import { plainToInstance } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateIf,
  validateSync,
} from 'class-validator';

export enum NodeEnv {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

export enum LlmVendor {
  Gemini = 'gemini',
}

export class EnvironmentVariables {
  @IsEnum(NodeEnv)
  NODE_ENV: NodeEnv = NodeEnv.Development;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 4000;

  @Matches(/^mongodb(\+srv)?:\/\//, { message: 'MONGODB_URI must be a MongoDB connection string' })
  MONGODB_URI: string;

  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['http', 'https'] })
  @Matches(/[^/]$/, { message: 'WEB_ORIGIN must not end with a slash' })
  WEB_ORIGIN: string;

  @MinLength(32)
  JWT_ACCESS_SECRET: string;

  @MinLength(32)
  JWT_REFRESH_SECRET: string;

  /** An empty value counts as not set. */
  @ValidateIf((env: EnvironmentVariables) => !!env.OPEN_LIBRARY_CONTACT)
  @IsEmail()
  OPEN_LIBRARY_CONTACT?: string;

  @IsEnum(LlmVendor)
  LLM_PROVIDER: LlmVendor = LlmVendor.Gemini;

  /** Without it the app runs, but the AI companion answers 503. */
  @IsOptional()
  @IsString()
  GEMINI_API_KEY?: string;

  /** Without it there are no Indian languages, and most languages have no audio. */
  @IsOptional()
  @IsString()
  SARVAM_API_KEY?: string;

  @IsNotEmpty()
  GEMINI_MODEL: string = 'gemini-3.5-flash-lite';
}

/** Stops the app at boot when an environment variable is missing or malformed. */
export function validateEnv(raw: Record<string, unknown>): EnvironmentVariables {
  const env = plainToInstance(EnvironmentVariables, raw, {
    enableImplicitConversion: true,
    exposeDefaultValues: true,
  });
  const errors = validateSync(env);

  const details = errors.flatMap((error) => Object.values(error.constraints ?? {}));
  // With one shared secret, a 30-day refresh token would also pass as an access token.
  if (env.JWT_ACCESS_SECRET && env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
    details.push('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  }

  if (details.length > 0) {
    throw new Error(`Invalid environment variables:\n- ${details.join('\n- ')}`);
  }
  return env;
}
