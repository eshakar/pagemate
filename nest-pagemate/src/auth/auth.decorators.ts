import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Request } from 'express';

export type AuthenticatedRequest = Request & { userId?: string };

export const IS_PUBLIC = 'isPublic';

/** Opts a route out of the global login check. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** The id of the logged-in user. Only use it on routes that are not `@Public()`. */
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const { userId } = context.switchToHttp().getRequest<AuthenticatedRequest>();
  if (!userId) throw new Error('@CurrentUser() was used on a public route');
  return userId;
});
