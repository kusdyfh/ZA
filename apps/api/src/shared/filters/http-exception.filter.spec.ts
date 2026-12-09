import type { ArgumentsHost } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import type { PinoLogger } from 'nestjs-pino';
import { TooManyLoginAttemptsError } from '../../infrastructure/security/too-many-login-attempts.error';
import { HttpExceptionFilter } from './http-exception.filter';

function run(exception: unknown) {
  const response = {
    setHeader: jest.fn(),
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;
  const logger = {
    setContext: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
  } as unknown as PinoLogger;

  new HttpExceptionFilter(logger).catch(exception, host);
  return response;
}

describe('HttpExceptionFilter', () => {
  it('answers a throttled request with 429 and a plain message', () => {
    const response = run(new ThrottlerException());

    expect(response.status).toHaveBeenCalledWith(429);
    expect(response.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please wait a moment and try again.',
      },
    });
  });

  it('answers a locked sign-in with 429 and a Retry-After header', () => {
    const response = run(new TooManyLoginAttemptsError(900));

    expect(response.status).toHaveBeenCalledWith(429);
    expect(response.setHeader).toHaveBeenCalledWith('Retry-After', '900');
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({
          code: 'TOO_MANY_LOGIN_ATTEMPTS',
        }) as unknown,
      }),
    );
  });

  it('hides the details of an unexpected error', () => {
    const response = run(
      new Error('connect ECONNREFUSED 10.0.0.5:5432 at /app/dist/main.js'),
    );

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Something went wrong. Please try again.',
      },
    });
  });
});
