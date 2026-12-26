import type { Server } from 'node:http';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { PinoLogger } from 'nestjs-pino';
import request, { type Response } from 'supertest';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import { HttpExceptionFilter } from '../../../shared/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../../shared/interceptors/response-envelope.interceptor';
import { InstagramPostsService } from '../application/instagram-posts.service';
import type { InstagramPicture, InstagramPost } from '../domain/instagram-post';
import {
  INSTAGRAM_POST_REPOSITORY,
  type InstagramPostRepository,
} from '../domain/instagram-post.repository';
import { InstagramController } from './instagram.controller';
import { StorefrontInstagramController } from './storefront-instagram.controller';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const LINK = 'https://www.instagram.com/p/ABC/';
const FRAMING = { zoom: 1.25, offsetX: 0, offsetY: -12.5 };

function postsOf(response: Response): Record<string, unknown>[] {
  return (response.body as { data: { posts: Record<string, unknown>[] } }).data
    .posts;
}

function errorCodeOf(response: Response): string {
  return (response.body as { error: { code: string } }).error.code;
}

/**
 * The Instagram routes through the API's own request pipeline
 * (validation, uploads, response envelope, error filter), with the
 * database swapped for memory. Sign-in and permissions are the global
 * guards' job and are covered by the auth integration tests.
 */
describe('Instagram routes', () => {
  let app: INestApplication;
  let server: Server;
  let stored: (InstagramPost & { picture: InstagramPicture })[] = [];
  let lastId = 0;

  beforeAll(async () => {
    const repository: InstagramPostRepository = {
      list: () => Promise.resolve(stored),
      add: (_storeId, { permalink, picture, framing }, keep) => {
        lastId += 1;
        stored = [
          {
            id: `post${lastId}`,
            permalink,
            picture,
            framing,
            createdAt: new Date('2026-12-26T10:00:00.000Z'),
          },
          ...stored.filter((post) => post.permalink !== permalink),
        ].slice(0, keep);
        return Promise.resolve();
      },
      setFraming: (_storeId, postId, framing) => {
        const post = stored.find(({ id }) => id === postId);
        if (post) post.framing = framing;
        return Promise.resolve(post !== undefined);
      },
      remove: (_storeId, postId) => {
        const before = stored.length;
        stored = stored.filter((post) => post.id !== postId);
        return Promise.resolve(stored.length < before);
      },
      findPicture: (_storeId, postId) =>
        Promise.resolve(
          stored.find((post) => post.id === postId)?.picture ?? null,
        ),
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [InstagramController, StorefrontInstagramController],
      providers: [
        InstagramPostsService,
        { provide: INSTAGRAM_POST_REPOSITORY, useValue: repository },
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
    stored = [];
    lastId = 0;
  });

  afterAll(async () => {
    await app.close();
  });

  function add(link: string, picture: Buffer = JPEG) {
    return request(server)
      .post('/v1/cms/instagram/posts')
      .field('link', link)
      .attach('file', picture, {
        filename: 'photo.jpg',
        contentType: 'image/jpeg',
      });
  }

  it('adds a post, and gives it to the admin and the storefront', async () => {
    const added = await add(
      'https://www.instagram.com/reel/XYZ/?igsh=abc',
    ).expect(201);
    const expected = [
      {
        id: 'post1',
        permalink: 'https://www.instagram.com/reel/XYZ/',
        isVideo: true,
        addedAt: '2026-12-26T10:00:00.000Z',
        imagePath: '/storefront/instagram/media/post1',
        framing: null,
      },
    ];

    expect(postsOf(added)).toEqual(expected);
    for (const path of ['/v1/cms/instagram', '/v1/storefront/instagram']) {
      expect(postsOf(await request(server).get(path).expect(200))).toEqual(
        expected,
      );
    }
  });

  it('keeps the four newest', async () => {
    for (const code of ['A', 'B', 'C', 'D', 'E']) {
      await add(`https://www.instagram.com/p/${code}/`).expect(201);
    }

    expect(
      postsOf(await request(server).get('/v1/cms/instagram')).map(
        ({ permalink }) => permalink,
      ),
    ).toEqual(
      ['E', 'D', 'C', 'B'].map(
        (code) => `https://www.instagram.com/p/${code}/`,
      ),
    );
  });

  it('turns away a link that is not a post', async () => {
    const response = await add('https://www.instagram.com/za_store0/').expect(
      400,
    );

    expect(errorCodeOf(response)).toBe('INSTAGRAM_LINK_INVALID');
    expect(stored).toEqual([]);
  });

  it('turns away a missing picture, and a file that only claims to be one', async () => {
    const missing = await request(server)
      .post('/v1/cms/instagram/posts')
      .field('link', LINK)
      .expect(400);
    const fake = await add(
      LINK,
      Buffer.from('<script>alert(1)</script>'),
    ).expect(400);

    expect(errorCodeOf(missing)).toBe('INSTAGRAM_PICTURE_INVALID');
    expect(errorCodeOf(fake)).toBe('INSTAGRAM_PICTURE_INVALID');
    expect(stored).toEqual([]);
  });

  it('turns away a picture over 10 MB, and a request with no link', async () => {
    await add(
      LINK,
      Buffer.concat([JPEG, Buffer.alloc(10 * 1024 * 1024)]),
    ).expect(413);
    await request(server)
      .post('/v1/cms/instagram/posts')
      .attach('file', JPEG, 'photo.jpg')
      .expect(400);
    expect(stored).toEqual([]);
  });

  it('adds a post with its picture already moved and zoomed', async () => {
    const added = await add(LINK)
      .field('framing[zoom]', String(FRAMING.zoom))
      .field('framing[offsetX]', String(FRAMING.offsetX))
      .field('framing[offsetY]', String(FRAMING.offsetY))
      .expect(201);

    expect(postsOf(added)[0]).toMatchObject({ framing: FRAMING });
  });

  it('moves and zooms the picture of a post that is already there', async () => {
    await add(LINK).expect(201);

    const framed = await request(server)
      .patch('/v1/cms/instagram/posts/post1')
      .send({ framing: FRAMING })
      .expect(200);
    expect(postsOf(framed)).toMatchObject([{ id: 'post1', framing: FRAMING }]);
    expect(
      postsOf(await request(server).get('/v1/storefront/instagram')),
    ).toMatchObject([{ id: 'post1', framing: FRAMING }]);

    const missing = await request(server)
      .patch('/v1/cms/instagram/posts/post9')
      .send({ framing: FRAMING })
      .expect(404);
    expect(errorCodeOf(missing)).toBe('INSTAGRAM_POST_NOT_FOUND');
  });

  it.each([
    {},
    { framing: null },
    { framing: 'middle' },
    { framing: { zoom: 1 } },
    { framing: { ...FRAMING, zoom: 0 } },
    { framing: { ...FRAMING, zoom: 11 } },
    { framing: { ...FRAMING, offsetX: 1501 } },
    { framing: { ...FRAMING, offsetY: 'up' } },
    { framing: { ...FRAMING, rotate: 90 } },
  ])('turns away the framing %j', async (body) => {
    await add(LINK).expect(201);

    await request(server)
      .patch('/v1/cms/instagram/posts/post1')
      .send(body)
      .expect(400);
    expect(stored[0]?.framing).toBeNull();
  });

  it('removes a post, once', async () => {
    await add(LINK).expect(201);

    const removed = await request(server)
      .delete('/v1/cms/instagram/posts/post1')
      .expect(200);
    expect(postsOf(removed)).toEqual([]);
    const again = await request(server)
      .delete('/v1/cms/instagram/posts/post1')
      .expect(404);
    expect(errorCodeOf(again)).toBe('INSTAGRAM_POST_NOT_FOUND');
  });

  it('serves a post’s picture as the image itself, kept a year; 404 for any other', async () => {
    await add(LINK).expect(201);

    const response = await request(server)
      .get('/v1/storefront/instagram/media/post1')
      .buffer(true)
      .parse((res, done) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => done(null, Buffer.concat(chunks)));
      })
      .expect(200);

    expect(response.headers['content-type']).toBe('image/jpeg');
    expect(response.headers['cache-control']).toBe(
      'public, max-age=31536000, immutable',
    );
    expect(Buffer.compare(response.body as Buffer, JPEG)).toBe(0);
    await request(server)
      .get('/v1/storefront/instagram/media/nothing-here')
      .expect(404);
  });
});
