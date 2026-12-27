import type { Server } from 'node:http';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DEFAULT_DOLL_SETTINGS, type DollSettings } from '@za/shared';
import type { PinoLogger } from 'nestjs-pino';
import request, { type Response } from 'supertest';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import { REQUIRE_PERMISSION_KEY } from '../../../shared/decorators/require-permission.decorator';
import { HttpExceptionFilter } from '../../../shared/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../../shared/interceptors/response-envelope.interceptor';
import { DollSettingsService } from '../application/doll-settings.service';
import {
  DOLL_SETTINGS_REPOSITORY,
  type DollSettingsRepository,
  type StoredDollSettings,
} from '../domain/doll-settings.repository';
import { DollSettingsController } from './doll-settings.controller';
import { StorefrontDollSettingsController } from './storefront-doll-settings.controller';

const STORE_ROUTE = '/v1/storefront/dolls/settings';
const STAFF_ROUTE = '/v1/dolls/settings';

const dataOf = (response: Response): unknown =>
  (response.body as { data: unknown }).data;

/**
 * The doll settings' routes through the API's own request pipeline
 * (validation, response envelope, error filter), with the database swapped
 * for memory. Sign-in and permissions are the global guards' job and are
 * covered by the auth integration tests.
 */
describe('Doll settings routes', () => {
  let app: INestApplication;
  let server: Server;
  let stored: StoredDollSettings | null;
  const save = jest.fn<Promise<StoredDollSettings>, [string, DollSettings]>();

  beforeAll(async () => {
    const repository: DollSettingsRepository = {
      find: () => Promise.resolve(stored),
      save,
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [DollSettingsController, StorefrontDollSettingsController],
      providers: [
        DollSettingsService,
        { provide: DOLL_SETTINGS_REPOSITORY, useValue: repository },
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
    save.mockImplementation((_storeId, settings) => {
      stored = { settings, updatedAt: new Date('2026-12-27T18:00:00.000Z') };
      return Promise.resolve(stored);
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('gives the default words and no discount until staff save', async () => {
    const forStore = await request(server).get(STORE_ROUTE).expect(200);
    expect(dataOf(forStore)).toEqual({ settings: DEFAULT_DOLL_SETTINGS });
    const forStaff = await request(server).get(STAFF_ROUTE).expect(200);
    expect(dataOf(forStaff)).toEqual({
      settings: DEFAULT_DOLL_SETTINGS,
      updatedAt: null,
    });
  });

  it('saves a discount and words, tidied, and the store reads them', async () => {
    const saved = await request(server)
      .put(STAFF_ROUTE)
      .send({
        settings: {
          ...DEFAULT_DOLL_SETTINGS,
          discount: { enabled: true, kind: 'price', value: 18_000 },
          texts: { ...DEFAULT_DOLL_SETTINGS.texts, slipTitle: '  وصفة  ZA ' },
          dolls: { 'variant-1': { name: 'نور' } },
        },
      })
      .expect(200);
    expect(save).toHaveBeenCalledWith('store-1', expect.anything());
    expect(dataOf(saved)).toMatchObject({
      updatedAt: '2026-12-27T18:00:00.000Z',
    });

    const read = await request(server).get(STORE_ROUTE).expect(200);
    expect(dataOf(read)).toMatchObject({
      settings: {
        discount: { enabled: true, kind: 'price', value: 18_000 },
        texts: { slipTitle: 'وصفة ZA' },
        dolls: { 'variant-1': { name: 'نور', dose: '' } },
      },
    });
  });

  it('says what is wrong, field by field, and saves nothing', async () => {
    const refused = await request(server)
      .put(STAFF_ROUTE)
      .send({
        settings: {
          discount: { enabled: true, kind: 'percent', value: 150 },
          texts: { slipButton: 'x'.repeat(30) },
        },
      })
      .expect(400);
    expect(refused.body).toMatchObject({
      error: {
        code: 'DOLL_SETTINGS_INVALID',
        details: [
          { field: 'settings.discount.value' },
          { field: 'settings.texts.slipButton' },
        ],
      },
    });
    await request(server)
      .put(STAFF_ROUTE)
      .send({ settings: 'all of them' })
      .expect(400);
    expect(save).not.toHaveBeenCalled();
  });

  it('is for staff who may set prices', () => {
    expect(
      Reflect.getMetadata(REQUIRE_PERMISSION_KEY, DollSettingsController),
    ).toBe('products.manage');
  });
});
