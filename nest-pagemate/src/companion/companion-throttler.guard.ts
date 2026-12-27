import { Injectable } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerModuleOptions } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../auth/auth.decorators';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/**
 * Every answer costs money, so each user gets a limited number of them.
 * shortcut: counts live in memory, so move them to Redis before running more than one API process.
 */
export const COMPANION_LIMITS: ThrottlerModuleOptions = {
  throttlers: [
    { name: 'minute', ttl: MINUTE_MS, limit: 10 },
    { name: 'day', ttl: DAY_MS, limit: 100 },
  ],
  errorMessage: (_context, { limit }) =>
    limit === 100
      ? 'You have reached the limit for today. Come back tomorrow.'
      : 'That was a lot of requests. Wait a minute and try again.',
};

/** Counts per user instead of per IP address, which all users share behind the web app. */
@Injectable()
export class CompanionThrottlerGuard extends ThrottlerGuard {
  protected override getTracker({ userId }: AuthenticatedRequest): Promise<string> {
    if (!userId) throw new Error('CompanionThrottlerGuard was used on a public route');
    return Promise.resolve(userId);
  }

  /** One count for recaps and questions together. */
  protected override generateKey(_context: unknown, userId: string, name: string): string {
    return `${name}:${userId}`;
  }
}
