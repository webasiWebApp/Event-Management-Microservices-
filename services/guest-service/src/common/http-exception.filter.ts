import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const known = exception instanceof HttpException;
    const statusCode = known ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    // Unexpected errors are logged, never sent to the caller.
    if (!known) this.logger.error(exception instanceof Error ? exception.stack : exception);
    const raw: any = known ? exception.getResponse() : 'Internal server error';
    const message = typeof raw === 'string' ? raw : raw.message ?? (exception as HttpException).message;
    const error = raw.error ?? STATUS_CODES[statusCode];
    const path = ctx.getRequest<Request>().url;
    ctx.getResponse<Response>().status(statusCode).json({ statusCode, message, error, path, timestamp: new Date().toISOString() });
  }
}
