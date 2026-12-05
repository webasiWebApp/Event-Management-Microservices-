import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';

// Errors that are the caller's fault but do not arrive as an HttpException.
function clientError(exception: any): HttpException | undefined {
  // Express body parser, e.g. 413 for an oversized body.
  if (exception?.expose && exception.status >= 400 && exception.status < 500) return new HttpException(exception.message, exception.status);
  // Postgres cannot store a NUL character in text.
  if (exception?.code === '22021') return new HttpException('Request contains characters that cannot be stored', HttpStatus.BAD_REQUEST);
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const known = exception instanceof HttpException ? exception : clientError(exception);
    const statusCode = known ? known.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    // Unexpected errors are logged, never sent to the caller.
    if (!known) this.logger.error(exception instanceof Error ? exception.stack : exception);
    const raw: any = known ? known.getResponse() : 'Internal server error';
    const message = typeof raw === 'string' ? raw : raw.message ?? known?.message;
    const error = raw.error ?? STATUS_CODES[statusCode];
    const path = ctx.getRequest<Request>().url;
    ctx.getResponse<Response>().status(statusCode).json({ statusCode, message, error, path, timestamp: new Date().toISOString() });
  }
}
