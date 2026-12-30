import type { Server } from 'node:http';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { StoreContext } from '../../../infrastructure/store/store-context.service';
import { REQUIRE_PERMISSION_KEY } from '../../../shared/decorators/require-permission.decorator';
import { ResponseEnvelopeInterceptor } from '../../../shared/interceptors/response-envelope.interceptor';
import { DollDiscountService } from '../../dolls/application/doll-discount.service';
import { DollSettingsService } from '../../dolls/application/doll-settings.service';
import { ListCustomerCartsUseCase } from '../application/use-cases/list-customer-carts.use-case';
import {
  CUSTOMER_CART_REPOSITORY,
  type CustomerCart,
  type CustomerCartRepository,
} from '../domain/repositories/customer-cart.repository';
import { CustomerCartsController } from './customer-carts.controller';

const scrub = {
  variantId: 'variant-1',
  productId: 'product-1',
  productName: 'Sparkle',
  placements: [],
  colorName: 'Navy',
  colorHex: '#001F3F',
  sizeLabel: 'M',
  photoUrl: 'https://api.test/navy.png',
  quantity: 2,
  unitPrice: 60_000,
  currencyCode: 'IQD',
};
const cart: CustomerCart = {
  id: 'cart-1',
  customer: {
    id: 'customer-1',
    firstName: 'Sara',
    lastName: 'Ali',
    email: 'sara@example.com',
    phone: '+9647701234567',
    marketingOptIn: false,
  },
  items: [
    scrub,
    {
      ...scrub,
      variantId: 'doll-1',
      productName: 'Doll',
      placements: ['DOLL_CABINET'],
      quantity: 1,
      unitPrice: 25_000,
    },
  ],
  lastActivityAt: new Date('2026-12-29T10:00:00.000Z'),
};

/** Through the API's own request pipeline, with the database swapped for memory. */
describe('GET /v1/customer-carts', () => {
  let app: INestApplication;
  let server: Server;
  const list = jest.fn<
    ReturnType<CustomerCartRepository['list']>,
    Parameters<CustomerCartRepository['list']>
  >();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CustomerCartsController],
      providers: [
        ListCustomerCartsUseCase,
        DollDiscountService,
        {
          provide: DollSettingsService,
          useValue: {
            get: () =>
              Promise.resolve({
                settings: {
                  discount: { enabled: true, kind: 'amount', value: 10_000 },
                },
              }),
          },
        },
        {
          provide: CUSTOMER_CART_REPOSITORY,
          useValue: {
            list,
            counts: () => Promise.resolve({ customers: 3, guests: 5 }),
          },
        },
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
    await app.init();
    server = app.getHttpServer() as Server;
  });

  beforeEach(() => {
    list.mockReset().mockResolvedValue({ carts: [cart], total: 21 });
  });

  afterAll(() => app.close());

  it('lists whose carts they are and what they cost, doll discount included', async () => {
    const response = await request(server)
      .get('/v1/customer-carts?search=0770&page=2&limit=20')
      .expect(200);

    const body = response.body as {
      data: Record<string, unknown>[];
      meta: unknown;
    };
    expect(body.meta).toEqual({
      page: 2,
      limit: 20,
      total: 21,
      totalPages: 2,
    });
    expect(body.data[0]).toMatchObject({
      id: 'cart-1',
      customer: { firstName: 'Sara', phone: '+9647701234567' },
      discountTotal: 10_000,
      total: 135_000,
      currencyCode: 'IQD',
      lastActivityAt: '2026-12-29T10:00:00.000Z',
    });
    expect(JSON.stringify(body)).not.toMatch(/token|placements/i);
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({
        storeId: 'store-1',
        owner: 'customers',
        skip: 20,
        take: 20,
        filter: expect.objectContaining({ phoneDigits: '770' }) as unknown,
      }),
    );
  });

  it('does not search among visitors, who have no name', async () => {
    await request(server)
      .get('/v1/customer-carts?owner=guests&search=sara')
      .expect(200);

    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'guests', filter: null }),
    );
  });

  it('refuses an owner it does not know', async () => {
    await request(server).get('/v1/customer-carts?owner=all').expect(400);
  });

  it('counts both kinds', async () => {
    const response = await request(server)
      .get('/v1/customer-carts/counts')
      .expect(200);
    expect(response.body).toMatchObject({ data: { customers: 3, guests: 5 } });
  });

  it('is only for staff who may see customers', () => {
    expect(
      Reflect.getMetadata(REQUIRE_PERMISSION_KEY, CustomerCartsController),
    ).toEqual(expect.stringContaining('customers'));
  });
});
