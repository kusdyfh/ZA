import type { Server } from 'node:http';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { PinoLogger } from 'nestjs-pino';
import request from 'supertest';
import { HttpExceptionFilter } from '../../../shared/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../../shared/interceptors/response-envelope.interceptor';
import { SecurityEventLogger } from '../../../infrastructure/security/security-event-logger';
import { RegisterCustomerUseCase } from '../application/use-cases/register-customer.use-case';
import { CustomerLoginUseCase } from '../application/use-cases/customer-login.use-case';
import { RefreshCustomerTokenUseCase } from '../application/use-cases/refresh-customer-token.use-case';
import { LogoutCustomerUseCase } from '../application/use-cases/logout-customer.use-case';
import { ResetCustomerPasswordUseCase } from '../application/use-cases/reset-customer-password.use-case';
import { PasswordResetLinkInvalidError } from '../domain/errors/customer.errors';
import { CustomerAuthController } from './customer-auth.controller';
import { CUSTOMER_TOKEN_SERVICE } from '../domain/services/customer-token.service';
import { CUSTOMER_REPOSITORY } from '../domain/repositories/customer.repository';

/**
 * The public "set a new password from a reset link" route through the
 * API's own request pipeline (validation, response envelope, error filter).
 * The use case itself is covered by its own spec.
 */
describe('POST /v1/customers/auth/reset-password', () => {
  let app: INestApplication;
  let server: Server;
  const execute = jest.fn();
  const record = jest.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CustomerAuthController],
      providers: [
        { provide: RegisterCustomerUseCase, useValue: {} },
        { provide: CustomerLoginUseCase, useValue: {} },
        { provide: RefreshCustomerTokenUseCase, useValue: {} },
        { provide: LogoutCustomerUseCase, useValue: {} },
        { provide: ResetCustomerPasswordUseCase, useValue: { execute } },
        { provide: SecurityEventLogger, useValue: { record } },
        // For the sign-out route's guard, which this spec doesn't call.
        { provide: CUSTOMER_TOKEN_SERVICE, useValue: {} },
        { provide: CUSTOMER_REPOSITORY, useValue: {} },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
    const logger = {
      setContext: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    } as unknown as PinoLogger;
    app.useGlobalFilters(new HttpExceptionFilter(logger));
    await app.init();
    server = app.getHttpServer() as Server;
  });

  beforeEach(() => {
    execute.mockReset();
    record.mockReset();
  });

  afterAll(async () => {
    await app.close();
  });

  const send = (body: object) =>
    request(server).post('/v1/customers/auth/reset-password').send(body);

  it('sets the password and logs it without the link or the password', async () => {
    execute.mockResolvedValue({ customerId: 'customer-1' });

    await send({
      token: 'x'.repeat(43),
      newPassword: 'a-brand-new-password',
    }).expect(204);

    expect(execute).toHaveBeenCalledWith({
      token: 'x'.repeat(43),
      newPassword: 'a-brand-new-password',
    });
    expect(record).toHaveBeenCalledWith(
      'password.reset_completed',
      expect.objectContaining({ actorType: 'CUSTOMER', userId: 'customer-1' }),
    );
    expect(JSON.stringify(record.mock.calls)).not.toContain(
      'a-brand-new-password',
    );
  });

  it('answers a used or expired link with one clear error', async () => {
    execute.mockRejectedValue(new PasswordResetLinkInvalidError());

    const response = await send({
      token: 'x'.repeat(43),
      newPassword: 'a-brand-new-password',
    }).expect(400);

    expect(response.body).toMatchObject({
      success: false,
      error: { code: 'PASSWORD_RESET_LINK_INVALID' },
    });
  });

  it('refuses a malformed request before it reaches the use case', async () => {
    await send({ token: 'short', newPassword: 'a-brand-new-password' }).expect(
      400,
    );
    await send({ token: 'x'.repeat(43), newPassword: 'short' }).expect(400);
    await send({ token: 'x'.repeat(43) }).expect(400);
    expect(execute).not.toHaveBeenCalled();
  });
});
