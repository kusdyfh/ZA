import type { Server } from 'node:http';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { PinoLogger } from 'nestjs-pino';
import request from 'supertest';
import { DEFAULT_STORE_CONTACT, type StoreContact } from '@za/shared';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import { HttpExceptionFilter } from '../../../shared/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../../shared/interceptors/response-envelope.interceptor';
import { GetStoreContactUseCase } from '../application/use-cases/get-store-contact.use-case';
import { UpdateStoreContactUseCase } from '../application/use-cases/update-store-contact.use-case';
import {
  STORE_CONTACT_REPOSITORY,
  type StoreContactRepository,
  type StoredStoreContact,
} from '../domain/repositories/store-contact.repository';
import { StoreContactController } from './store-contact.controller';
import { StorefrontStoreContactController } from './storefront-store-contact.controller';

/**
 * The two contact routes through the API's own request pipeline
 * (validation, response envelope, error filter), with the database swapped
 * for memory. Sign-in and permissions are the global guards' job and are
 * covered by the auth integration tests.
 */
describe('store contact routes', () => {
  let app: INestApplication;
  let server: Server;
  let stored: StoredStoreContact | null;
  const save = jest.fn<Promise<StoredStoreContact>, [string, StoreContact]>();

  beforeAll(async () => {
    const repository: StoreContactRepository = {
      find: () => Promise.resolve(stored),
      save,
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [StoreContactController, StorefrontStoreContactController],
      providers: [
        GetStoreContactUseCase,
        UpdateStoreContactUseCase,
        { provide: STORE_CONTACT_REPOSITORY, useValue: repository },
        {
          provide: StoreContext,
          useValue: { getCurrentStoreId: () => Promise.resolve('store-1') },
        },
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
    stored = null;
    save.mockReset();
    save.mockImplementation((_storeId, contact) => {
      stored = { contact, updatedAt: new Date('2026-12-19T09:00:00.000Z') };
      return Promise.resolve(stored);
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const saveContact = (body: unknown) =>
    request(server)
      .put('/v1/cms/store-contact')
      .send(body as object);

  it('gives the storefront the defaults until contacts are saved', async () => {
    const response = await request(server)
      .get('/v1/storefront/cms/store-contact')
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      data: { contact: DEFAULT_STORE_CONTACT },
    });
  });

  it('saves the contacts tidied, and the storefront then shows them', async () => {
    const response = await saveContact({
      contact: {
        email: 'help@za-store.com',
        phone: '',
        whatsapp: '0770 123 4567',
        address: '',
        socials: [{ platform: 'tiktok', url: '@za_store' }],
      },
    }).expect(200);

    const expected = {
      email: 'help@za-store.com',
      phone: '',
      whatsapp: '+9647701234567',
      address: '',
      socials: [
        { platform: 'tiktok', url: 'https://www.tiktok.com/@za_store' },
      ],
    };
    expect(save).toHaveBeenCalledWith('store-1', expected);
    expect(response.body).toEqual({
      success: true,
      data: { contact: expected, updatedAt: '2026-12-19T09:00:00.000Z' },
    });
    const storefront = await request(server)
      .get('/v1/storefront/cms/store-contact')
      .expect(200);
    expect(
      (storefront.body as { data: { contact: StoreContact } }).data.contact,
    ).toEqual(expected);
  });

  it('turns away a link to another site with STORE_CONTACT_INVALID, and saves nothing', async () => {
    const response = await saveContact({
      contact: {
        ...DEFAULT_STORE_CONTACT,
        socials: [
          { platform: 'instagram', url: 'https://phishing.example/za' },
        ],
      },
    }).expect(400);

    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: 'STORE_CONTACT_INVALID',
        details: [{ field: 'contact.socials.0' }],
      },
    });
    expect(save).not.toHaveBeenCalled();
  });
});
