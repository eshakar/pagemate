import { z } from 'zod';

/** Rule for number inputs registered with `valueAsNumber`. */
export function wholeNumber(min: number, max: number) {
  const message = `Enter a whole number from ${min} to ${max}`;
  return z.number(message).int(message).min(min, message).max(max, message);
}
