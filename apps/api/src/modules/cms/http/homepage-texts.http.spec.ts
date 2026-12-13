import type { Server } from 'node:http';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { PinoLogger } from 'nestjs-pino';
import request from 'supertest';
import { DEFAULT_HOMEPAGE_TEXTS, type HomepageTexts } from '@za/shared';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import { HttpExceptionFilter } from '../../../shared/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../../shared/interceptors/response-envelope.interceptor';
import { GetHomepageTextsUseCase } from '../application/use-cases/get-homepage-texts.use-case';
import { UpdateHomepageTextsUseCase } from '../application/use-cases/update-homepage-texts.use-case';
import {
  HOMEPAGE_TEXTS_REPOSITORY,
  type HomepageTextsRepository,
  type StoredHomepageTexts,
} from '../domain/repositories/homepage-texts.repository';
import { HomepageTextsController } from './homepage-texts.controller';
import { StorefrontHomepageTextsController } from './storefront-homepage-texts.controller';

/**
 * The two homepage-texts routes through the API's own request pipeline
 * (validation, response envelope, error filter), with the database swapped
 * for memory. Sign-in and permissions are the global guards' job and are
 * covered by the auth integration tests.
 */
describe('homepage texts routes', () => {
  let app: INestApplication;
  let server: Server;
  let stored: StoredHomepageTexts | null;
  const save = jest.fn<
    Promise<StoredHomepageTexts>,
    [string, Partial<HomepageTexts>]
  >();

  beforeAll(async () => {
    const repository: HomepageTextsRepository = {
      find: () => Promise.resolve(stored),
      save,
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [HomepageTextsController, StorefrontHomepageTextsController],
      providers: [
        GetHomepageTextsUseCase,
        UpdateHomepageTextsUseCase,
        { provide: HOMEPAGE_TEXTS_REPOSITORY, useValue: repository },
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
    save.mockImplementation((_storeId, texts) => {
      stored = { texts, updatedAt: new Date('2026-12-13T10:00:00.000Z') };
      return Promise.resolve(stored);
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('gives the storefront every text, the originals until something is saved', async () => {
    const response = await request(server)
      .get('/v1/storefront/cms/homepage-texts')
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      data: { texts: DEFAULT_HOMEPAGE_TEXTS },
    });
  });

  it('saves only what changed, tidied, and the storefront then shows it', async () => {
    const response = await request(server)
      .put('/v1/cms/homepage-texts')
      .send({
        texts: {
          'artWall.title': '  جدار   الفن \n',
          'hero.title': 'Find your fit.',
          'lookbook.coverTitle': '',
          'not.a.field': 'ignored',
        },
      })
      .expect(200);

    expect(save).toHaveBeenCalledWith('store-1', {
      'artWall.title': 'جدار الفن',
    });
    const body = response.body as {
      data: { texts: HomepageTexts; updatedAt: string };
    };
    expect(body.data.updatedAt).toBe('2026-12-13T10:00:00.000Z');
    expect(body.data.texts['artWall.title']).toBe('جدار الفن');
    expect(body.data.texts['lookbook.coverTitle']).toBe('The ZA Edit');

    const storefront = await request(server)
      .get('/v1/storefront/cms/homepage-texts')
      .expect(200);
    expect(
      (storefront.body as { data: { texts: HomepageTexts } }).data.texts[
        'artWall.title'
      ],
    ).toBe('جدار الفن');
  });

  it('turns away a body that is not a set of texts', async () => {
    await request(server)
      .put('/v1/cms/homepage-texts')
      .send({ texts: 'hello' })
      .expect(400);
    await request(server)
      .put('/v1/cms/homepage-texts')
      .send({ texts: {}, theme: 'dark' })
      .expect(400);

    expect(save).not.toHaveBeenCalled();
  });

  it('names the text that is too long and saves nothing', async () => {
    const response = await request(server)
      .put('/v1/cms/homepage-texts')
      .send({ texts: { 'hero.button': 'x'.repeat(41) } })
      .expect(400);

    expect(response.body).toEqual({
      success: false,
      error: {
        code: 'HOMEPAGE_TEXT_TOO_LONG',
        message: 'Some homepage texts are longer than allowed.',
        details: [
          {
            field: 'texts.hero.button',
            message: 'Must be at most 40 characters.',
          },
        ],
      },
    });
    expect(save).not.toHaveBeenCalled();
  });
});
