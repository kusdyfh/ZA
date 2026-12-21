import type { Server } from 'node:http';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { PinoLogger } from 'nestjs-pino';
import request from 'supertest';
import { DEFAULT_BRAND_STORY, type BrandStory } from '@za/shared';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import { HttpExceptionFilter } from '../../../shared/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../../shared/interceptors/response-envelope.interceptor';
import { GetBrandStoryUseCase } from '../application/use-cases/get-brand-story.use-case';
import { UpdateBrandStoryUseCase } from '../application/use-cases/update-brand-story.use-case';
import {
  BRAND_STORY_REPOSITORY,
  type BrandStoryRepository,
  type StoredBrandStory,
} from '../domain/repositories/brand-story.repository';
import { BrandStoryController } from './brand-story.controller';
import { StorefrontBrandStoryController } from './storefront-brand-story.controller';

/**
 * The two brand-story routes through the API's own request pipeline
 * (validation, response envelope, error filter), with the database swapped
 * for memory. Sign-in and permissions are the global guards' job and are
 * covered by the auth integration tests.
 */
describe('brand story routes', () => {
  let app: INestApplication;
  let server: Server;
  let stored: StoredBrandStory | null;
  const save = jest.fn<Promise<StoredBrandStory>, [string, BrandStory]>();

  beforeAll(async () => {
    const repository: BrandStoryRepository = {
      find: () => Promise.resolve(stored),
      save,
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [BrandStoryController, StorefrontBrandStoryController],
      providers: [
        GetBrandStoryUseCase,
        UpdateBrandStoryUseCase,
        { provide: BRAND_STORY_REPOSITORY, useValue: repository },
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
    save.mockImplementation((_storeId, story) => {
      stored = { story, updatedAt: new Date('2026-12-19T09:00:00.000Z') };
      return Promise.resolve(stored);
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const saveStory = (body: unknown) =>
    request(server)
      .put('/v1/cms/brand-story')
      .send(body as object);

  it('gives the homepage the default story until one is saved', async () => {
    const response = await request(server)
      .get('/v1/storefront/cms/brand-story')
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      data: { story: DEFAULT_BRAND_STORY },
    });
  });

  it('saves a story, and the homepage then tells it', async () => {
    const story = {
      ...DEFAULT_BRAND_STORY,
      title: 'قصتنا',
      quote: '',
      pages: [{ eyebrow: '٢٠٢٤', title: 'البداية', text: 'من هنا بدأنا.' }],
    };

    const response = await saveStory({ story }).expect(200);

    expect(save).toHaveBeenCalledWith('store-1', story);
    expect(response.body).toEqual({
      success: true,
      data: { story, updatedAt: '2026-12-19T09:00:00.000Z' },
    });
    const homepage = await request(server)
      .get('/v1/storefront/cms/brand-story')
      .expect(200);
    expect(
      (homepage.body as { data: { story: BrandStory } }).data.story,
    ).toEqual(story);
  });

  it('turns away an empty page with BRAND_STORY_INVALID, and saves nothing', async () => {
    const response = await saveStory({
      story: {
        ...DEFAULT_BRAND_STORY,
        pages: [{ eyebrow: 'Chapter one', title: ' ', text: '' }],
      },
    }).expect(400);

    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: 'BRAND_STORY_INVALID',
        details: [
          {
            field: 'story.pages.0',
            message: 'A page needs a title or a text.',
          },
        ],
      },
    });
    expect(save).not.toHaveBeenCalled();
  });

  it('turns away a body without a story', async () => {
    await saveStory({ story: 'once upon a time' }).expect(400);
    await saveStory({}).expect(400);
    expect(save).not.toHaveBeenCalled();
  });
});
