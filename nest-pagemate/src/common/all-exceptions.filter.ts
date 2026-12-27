import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

/**
 * Every error leaves the API as `{ statusCode, message, error? }`. Errors nobody expected are
 * logged with their stack, and the client only learns that something went wrong.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const request = host.switchToHttp().getRequest<Request>();
    const response = host.switchToHttp().getResponse<Response>();

    const known = toHttpException(exception);
    if (!known) {
      const stack = exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(`${request.method} ${request.path} failed`, stack);
    }
    if (response.headersSent) {
      response.end();
      return;
    }

    const error = known ?? new InternalServerErrorException('Something went wrong. Try again.');
    const statusCode = error.getStatus();
    const body = error.getResponse();
    response
      .status(statusCode)
      .json(typeof body === 'string' ? { statusCode, message: body } : body);
  }
}

function toHttpException(exception: unknown): HttpException | null {
  if (exception instanceof HttpException) return exception;
  // Express middleware throws plain errors with a status, for example for a body that is too large.
  if (exception instanceof Error && 'status' in exception) {
    const { status } = exception;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return new HttpException(exception.message, status);
    }
  }
  return null;
}
