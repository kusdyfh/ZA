import type { Server } from 'node:http';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { PinoLogger } from 'nestjs-pino';
import request, { type Response } from 'supertest';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import { HttpExceptionFilter } from '../../../shared/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../../shared/interceptors/response-envelope.interceptor';
import { CollaborationsService } from '../application/collaborations.service';
import {
  COLLABORATION_REPOSITORY,
  type Collaboration,
  type CollaborationQuery,
  type CollaborationRepository,
} from '../domain/collaboration.repository';
import { CollaborationsController } from './collaborations.controller';
import { StorefrontCollaborationsController } from './storefront-collaborations.controller';

const STORE_ROUTE = '/v1/storefront/collaborations';
const STAFF_ROUTE = '/v1/cms/collaborations';

const SARA = {
  email: 'Sara@Example.com',
  platform: 'instagram',
  account: '@Sara.Style',
  followers: 100_000,
};

const dataOf = (response: Response): unknown =>
  (response.body as { data: unknown }).data;

/**
 * The collaboration routes through the API's own request pipeline
 * (validation, response envelope, error filter, rate limit), with the
 * database swapped for memory. Sign-in and permissions are the global
 * guards' job and are covered by the auth integration tests.
 */
describe('Collaboration routes', () => {
  let app: INestApplication;
  let server: Server;
  let stored: Collaboration[];
  let queries: CollaborationQuery[];

  // A new app each time, so the rate limit starts over.
  beforeEach(async () => {
    stored = [];
    queries = [];
    const repository: CollaborationRepository = {
      save: (_storeId, saved) => {
        stored = [
          {
            ...saved,
            id: `request${stored.length + 1}`,
            status: 'NEW',
            note: '',
            requestedAt: new Date('2026-12-26T10:00:00.000Z'),
          },
          ...stored,
        ];
        return Promise.resolve();
      },
      list: (query) => {
        queries.push(query);
        return Promise.resolve({ collaborations: stored, total: 41 });
      },
      counts: () =>
        Promise.resolve({ NEW: 3, CONTACTED: 1, AGREED: 0, DECLINED: 2 }),
      update: (_storeId, id, changes) => {
        const found = stored.find((item) => item.id === id);
        if (!found) return Promise.resolve(null);
        if (changes.status) found.status = changes.status;
        if (changes.note !== undefined) found.note = changes.note;
        return Promise.resolve(found);
      },
      remove: (_storeId, id) => {
        const before = stored.length;
        stored = stored.filter((item) => item.id !== id);
        return Promise.resolve(stored.length < before);
      },
    };
    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
      ],
      controllers: [
        CollaborationsController,
        StorefrontCollaborationsController,
      ],
      providers: [
        CollaborationsService,
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: COLLABORATION_REPOSITORY, useValue: repository },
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

  afterEach(async () => {
    await app.close();
  });

  it('takes a request from the store and shows it to staff, saying nothing back', async () => {
    const sent = await request(server).post(STORE_ROUTE).send(SARA).expect(204);
    expect(sent.text).toBe('');

    const listed = await request(server).get(STAFF_ROUTE).expect(200);
    expect(listed.body).toEqual({
      success: true,
      data: [
        {
          id: 'request1',
          email: 'sara@example.com',
          platform: 'instagram',
          username: 'sara.style',
          followers: 100_000,
          status: 'NEW',
          note: '',
          requestedAt: '2026-12-26T10:00:00.000Z',
        },
      ],
      meta: { page: 1, limit: 20, total: 41, totalPages: 3 },
    });
  });

  it('says what needs correcting, field by field, and stores nothing', async () => {
    const response = await request(server)
      .post(STORE_ROUTE)
      .send({ ...SARA, email: 'sara', account: 'https://evil.example/sara' })
      .expect(400);

    expect(response.body).toMatchObject({
      error: {
        code: 'COLLABORATION_REQUEST_INVALID',
        details: [{ field: 'email' }, { field: 'account' }],
      },
    });
    expect(stored).toEqual([]);
  });

  it.each([
    ['an unknown network', { platform: 'myspace' }],
    ['a number of followers that is not one of the ranges', { followers: 7 }],
    ['anything extra, such as a status', { status: 'AGREED' }],
  ])('refuses %s', async (_what, changes) => {
    await request(server)
      .post(STORE_ROUTE)
      .send({ ...SARA, ...changes })
      .expect(400);
    expect(stored).toEqual([]);
  });

  it('lets a visitor send five in ten minutes', async () => {
    for (let sent = 0; sent < 5; sent += 1) {
      await request(server).post(STORE_ROUTE).send(SARA).expect(204);
    }
    const refused = await request(server).post(STORE_ROUTE).send(SARA);

    expect(refused.status).toBe(429);
    expect(stored).toHaveLength(5);
  });

  it('passes on what staff filter, search and sort by', async () => {
    await request(server)
      .get(
        `${STAFF_ROUTE}?status=NEW&search=%20@Sara&sort=followers:desc&page=2&limit=50`,
      )
      .expect(200);
    await request(server).get(`${STAFF_ROUTE}?sort=email:asc`).expect(200);
    await request(server).get(`${STAFF_ROUTE}?status=MAYBE`).expect(400);

    expect(queries).toEqual([
      {
        storeId: 'store-1',
        status: 'NEW',
        search: 'sara',
        order: 'mostFollowers',
        skip: 50,
        take: 50,
      },
      {
        storeId: 'store-1',
        status: undefined,
        search: '',
        order: 'newest',
        skip: 0,
        take: 20,
      },
    ]);
  });

  it('counts the requests of each status', async () => {
    const response = await request(server)
      .get(`${STAFF_ROUTE}/counts`)
      .expect(200);
    expect(dataOf(response)).toEqual({
      NEW: 3,
      CONTACTED: 1,
      AGREED: 0,
      DECLINED: 2,
    });
  });

  it('changes the status and the note, each on its own', async () => {
    await request(server).post(STORE_ROUTE).send(SARA).expect(204);

    await request(server)
      .patch(`${STAFF_ROUTE}/request1`)
      .send({ note: '  Two stories in January  ' })
      .expect(200);
    const response = await request(server)
      .patch(`${STAFF_ROUTE}/request1`)
      .send({ status: 'AGREED' })
      .expect(200);

    expect(dataOf(response)).toMatchObject({
      id: 'request1',
      status: 'AGREED',
      note: 'Two stories in January',
    });
    await request(server)
      .patch(`${STAFF_ROUTE}/request1`)
      .send({ note: 'x'.repeat(1001) })
      .expect(400);
    await request(server)
      .patch(`${STAFF_ROUTE}/request1`)
      .send({ email: 'other@example.com' })
      .expect(400);
  });

  it('deletes a request, and says when one is no longer there', async () => {
    await request(server).post(STORE_ROUTE).send(SARA).expect(204);

    await request(server).delete(`${STAFF_ROUTE}/request1`).expect(204);
    expect(stored).toEqual([]);
    for (const response of [
      await request(server).delete(`${STAFF_ROUTE}/request1`),
      await request(server)
        .patch(`${STAFF_ROUTE}/request1`)
        .send({ status: 'NEW' }),
    ]) {
      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({
        error: { code: 'COLLABORATION_NOT_FOUND' },
      });
    }
  });
});
