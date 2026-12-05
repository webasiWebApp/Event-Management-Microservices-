import 'reflect-metadata';
import { Logger, NotFoundException, ValidationPipe } from '@nestjs/common';
import { IsEmail } from 'class-validator';
import { HttpExceptionFilter } from '../src/common/http-exception.filter';

class Dto { @IsEmail() email: string; }

describe('HttpExceptionFilter', () => {
  const send = (exception: unknown) => {
    const response = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    new HttpExceptionFilter().catch(exception, { switchToHttp: () => ({ getRequest: () => ({ url: '/x' }), getResponse: () => response }) } as any);
    return response.json.mock.calls[0][0];
  };

  it('lists validation errors as readable strings', async () => {
    const error = await new ValidationPipe().transform({ email: 'nope' }, { type: 'body', metatype: Dto }).catch((e) => e);
    expect(send(error)).toEqual({ statusCode: 400, message: ['email must be an email'], error: 'Bad Request', path: '/x', timestamp: expect.any(String) });
  });

  it('keeps the message of other HTTP errors', () => {
    expect(send(new NotFoundException('Guest not found'))).toMatchObject({ statusCode: 404, message: 'Guest not found', error: 'Not Found' });
  });

  it('gives a 4xx for caller mistakes that are not HttpExceptions', () => {
    expect(send({ expose: true, status: 413, message: 'request entity too large' })).toMatchObject({ statusCode: 413, message: 'request entity too large' });
    expect(send({ code: '22021' })).toMatchObject({ statusCode: 400 });
  });

  it('hides details of unexpected errors', () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    expect(send(new Error('password=secret'))).toMatchObject({ statusCode: 500, message: 'Internal server error', error: 'Internal Server Error' });
  });
});
