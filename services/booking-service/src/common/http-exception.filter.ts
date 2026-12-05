import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const statusCode = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    if (!(exception instanceof HttpException)) this.logger.error(exception instanceof Error ? exception.stack : exception);
    const raw: any = exception instanceof HttpException ? exception.getResponse() : 'Internal server error';
    const message = typeof raw === 'string' ? raw : raw.message ?? raw;
    const error = raw?.error ?? HttpStatus[statusCode];
    ctx.getResponse<Response>().status(statusCode).json({ statusCode, message, error, path: ctx.getRequest<Request>().url, timestamp: new Date().toISOString() });
  }
}
