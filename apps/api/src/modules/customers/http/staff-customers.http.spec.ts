import type { Server } from 'node:http';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { PinoLogger } from 'nestjs-pino';
import request from 'supertest';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import { SecurityEventLogger } from '../../../infrastructure/security/security-event-logger';
import { HttpExceptionFilter } from '../../../shared/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../../shared/interceptors/response-envelope.interceptor';
import { CreatePasswordResetLinkUseCase } from '../application/use-cases/create-password-reset-link.use-case';
import { GetCustomerUseCase } from '../application/use-cases/get-customer.use-case';
import { ListCustomerOrdersUseCase } from '../application/use-cases/list-customer-orders.use-case';
import { ListCustomersUseCase } from '../application/use-cases/list-customers.use-case';
import {
  CUSTOMER_DIRECTORY_REPOSITORY,
  type CustomerDirectoryRepository,
} from '../domain/repositories/customer-directory.repository';
import { StaffCustomerController } from './staff-customer.controller';

/**
 * The staff's list of customer accounts through the API's own request
 * pipeline (validation, response envelope, error filter), with the
 * database swapped for memory. Sign-in and permissions are the global
 * guards' job and are covered by the auth integration tests.
 */
describe('GET /v1/customers', () => {
  let app: INestApplication;
  let server: Server;
  const list = jest.fn<
    ReturnType<CustomerDirectoryRepository['list']>,
    Parameters<CustomerDirectoryRepository['list']>
  >();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [StaffCustomerController],
      providers: [
        ListCustomersUseCase,
        { provide: CUSTOMER_DIRECTORY_REPOSITORY, useValue: { list } },
        {
          provide: StoreContext,
          useValue: { getCurrentStoreId: () => Promise.resolve('store-1') },
        },
        { provide: GetCustomerUseCase, useValue: {} },
        { provide: ListCustomerOrdersUseCase, useValue: {} },
        { provide: CreatePasswordResetLinkUseCase, useValue: {} },
        { provide: SecurityEventLogger, useValue: { record: jest.fn() } },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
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
    list.mockReset();
    list.mockResolvedValue({
      entries: [
        {
          id: 'customer-1',
          firstName: 'Sara',
          lastName: 'Ali',
          email: 'sara@example.com',
          phone: '+9647701234567',
          marketingOptIn: false,
          orderCount: 2,
          createdAt: new Date('2026-12-20T10:00:00.000Z'),
        },
      ],
      total: 41,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists the accounts with how many there are in all', async () => {
    const response = await request(server).get('/v1/customers').expect(200);

    expect(response.body).toEqual({
      success: true,
      data: [
        {
          id: 'customer-1',
          firstName: 'Sara',
          lastName: 'Ali',
          email: 'sara@example.com',
          phone: '+9647701234567',
          marketingOptIn: false,
          orderCount: 2,
          createdAt: '2026-12-20T10:00:00.000Z',
        },
      ],
      meta: { page: 1, limit: 20, total: 41, totalPages: 3 },
    });
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({ storeId: 'store-1', skip: 0, take: 20 }),
    );
  });

  it('searches, sorts and pages', async () => {
    const response = await request(server)
      .get('/v1/customers')
      .query({ search: 'sara', sort: 'name:asc', page: 2, limit: 10 })
      .expect(200);

    expect((response.body as { meta: unknown }).meta).toEqual({
      page: 2,
      limit: 10,
      total: 41,
      totalPages: 5,
    });
    expect(list).toHaveBeenCalledWith({
      storeId: 'store-1',
      filter: { text: 'sara', words: ['sara'], phoneDigits: null },
      sort: { field: 'name', direction: 'asc' },
      skip: 10,
      take: 10,
    });
  });

  it('says one page when nobody has signed up yet', async () => {
    list.mockResolvedValue({ entries: [], total: 0 });

    const response = await request(server).get('/v1/customers').expect(200);

    expect(response.body).toEqual({
      success: true,
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });
  });

  it('refuses pages too big or unknown filters', async () => {
    await request(server).get('/v1/customers?limit=500').expect(400);
    await request(server).get('/v1/customers?page=0').expect(400);
    await request(server).get('/v1/customers?role=admin').expect(400);
    expect(list).not.toHaveBeenCalled();
  });
});
