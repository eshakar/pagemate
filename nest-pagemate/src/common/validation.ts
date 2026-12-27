import { Transform } from 'class-transformer';
import { ValidateIf } from 'class-validator';

/** Makes a field optional. Unlike `@IsOptional()`, it still rejects an explicit null. */
export const IfProvided = () => ValidateIf((_object, value) => value !== undefined);

export const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));
