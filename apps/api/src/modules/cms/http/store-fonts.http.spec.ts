import type { Server } from 'node:http';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { PinoLogger } from 'nestjs-pino';
import request from 'supertest';
import { DEFAULT_STORE_FONTS, type StoreFonts } from '@za/shared';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import { HttpExceptionFilter } from '../../../shared/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../../shared/interceptors/response-envelope.interceptor';
import { GetStoreFontsUseCase } from '../application/use-cases/get-store-fonts.use-case';
import { UpdateStoreFontsUseCase } from '../application/use-cases/update-store-fonts.use-case';
import {
  STORE_FONTS_REPOSITORY,
  type StoreFontsRepository,
  type StoredStoreFonts,
} from '../domain/repositories/store-fonts.repository';
import { StoreFontsController } from './store-fonts.controller';
import { StorefrontStoreFontsController } from './storefront-store-fonts.controller';

/**
 * The two store-fonts routes through the API's own request pipeline
 * (validation, response envelope, error filter), with the database swapped
 * for memory. Sign-in and permissions are the global guards' job and are
 * covered by the auth integration tests.
 */
describe('store fonts routes', () => {
  let app: INestApplication;
  let server: Server;
  let stored: StoredStoreFonts | null;
  const save = jest.fn<
    Promise<StoredStoreFonts>,
    [string, Partial<StoreFonts>]
  >();

  beforeAll(async () => {
    const repository: StoreFontsRepository = {
      find: () => Promise.resolve(stored),
      save,
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [StoreFontsController, StorefrontStoreFontsController],
      providers: [
        GetStoreFontsUseCase,
        UpdateStoreFontsUseCase,
        { provide: STORE_FONTS_REPOSITORY, useValue: repository },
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
    save.mockImplementation((_storeId, fonts) => {
      stored = { fonts, updatedAt: new Date('2026-12-13T12:00:00.000Z') };
      return Promise.resolve(stored);
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const saveFonts = (body: unknown) =>
    request(server)
      .put('/v1/cms/store-fonts')
      .send(body as object);

  it('gives the storefront the default fonts until a choice is saved', async () => {
    const response = await request(server)
      .get('/v1/storefront/cms/store-fonts')
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      data: { fonts: DEFAULT_STORE_FONTS },
    });
  });

  it('saves only the roles that changed, and the storefront then uses them', async () => {
    const response = await saveFonts({
      fonts: {
        display: 'amiri',
        body: DEFAULT_STORE_FONTS.body,
        script: 'ruwudu',
      },
    }).expect(200);

    expect(save).toHaveBeenCalledWith('store-1', {
      display: 'amiri',
      script: 'ruwudu',
    });
    expect(response.body).toEqual({
      success: true,
      data: {
        fonts: {
          display: 'amiri',
          body: DEFAULT_STORE_FONTS.body,
          script: 'ruwudu',
        },
        updatedAt: '2026-12-13T12:00:00.000Z',
      },
    });

    const storefront = await request(server)
      .get('/v1/storefront/cms/store-fonts')
      .expect(200);
    expect(
      (storefront.body as { data: { fonts: StoreFonts } }).data.fonts,
    ).toEqual({
      display: 'amiri',
      body: DEFAULT_STORE_FONTS.body,
      script: 'ruwudu',
    });
  });

  it('turns away a font that is not offered for its role, and saves nothing', async () => {
    const response = await saveFonts({
      // A heading font, not one for text.
      fonts: { ...DEFAULT_STORE_FONTS, body: 'reem-kufi' },
    }).expect(400);

    expect(
      (
        response.body as {
          error: { code: string; details: { field: string }[] };
        }
      ).error,
    ).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [expect.objectContaining({ field: 'fonts.body' })],
    });
    expect(save).not.toHaveBeenCalled();
  });

  it('turns away a choice that is missing a role or carries anything else', async () => {
    await saveFonts({ fonts: { display: 'amiri', body: 'rubik' } }).expect(400);
    await saveFonts({
      fonts: { ...DEFAULT_STORE_FONTS, latin: 'inter' },
    }).expect(400);
    await saveFonts({ fonts: 'amiri' }).expect(400);
    await saveFonts({ display: 'amiri' }).expect(400);

    expect(save).not.toHaveBeenCalled();
  });
});
