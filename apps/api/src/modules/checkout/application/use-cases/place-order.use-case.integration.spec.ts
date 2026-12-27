import { randomUUID } from 'node:crypto';
import { normalizeDollSettings } from '@za/shared';
import { ActorType } from '@za/types';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { PrismaCartRepository } from '../../infrastructure/repositories/prisma-cart.repository';
import { PrismaProductVariantRepository } from '../../../catalog/infrastructure/repositories/prisma-product-variant.repository';
import { PrismaProductRepository } from '../../../catalog/infrastructure/repositories/prisma-product.repository';
import { PrismaWarehouseRepository } from '../../../inventory/infrastructure/repositories/prisma-warehouse.repository';
import { PrismaVariantStockRepository } from '../../../inventory/infrastructure/repositories/prisma-variant-stock.repository';
import { PrismaStockReservationRepository } from '../../../inventory/infrastructure/repositories/prisma-stock-reservation.repository';
import { CreateStockReservationUseCase } from '../../../inventory/application/use-cases/create-stock-reservation.use-case';
import { ConfirmStockReservationUseCase } from '../../../inventory/application/use-cases/confirm-stock-reservation.use-case';
import { ReleaseStockReservationUseCase } from '../../../inventory/application/use-cases/release-stock-reservation.use-case';
import { GetStockReservationUseCase } from '../../../inventory/application/use-cases/get-stock-reservation.use-case';
import { ProcessReturnUseCase } from '../../../inventory/application/use-cases/process-return.use-case';
import { STOCK_MOVEMENT_TYPE } from '../../../inventory/domain/constants/stock-movement-type.constants';
import { PrismaOrderRepository } from '../../../orders/infrastructure/repositories/prisma-order.repository';
import { PrismaOutboxRepository } from '../../../../infrastructure/events/prisma-outbox.repository';
import { CancelOrderUseCase } from '../../../orders/application/use-cases/cancel-order.use-case';
import { PrismaShippingZoneRepository } from '../../../shipping/infrastructure/repositories/prisma-shipping-zone.repository';
import { PrismaShippingMethodRepository } from '../../../shipping/infrastructure/repositories/prisma-shipping-method.repository';
import { PrismaShippingRateRepository } from '../../../shipping/infrastructure/repositories/prisma-shipping-rate.repository';
import { PrismaShipmentRepository } from '../../../shipping/infrastructure/repositories/prisma-shipment.repository';
import { QuoteShippingRateUseCase } from '../../../shipping/application/use-cases/quote-shipping-rate.use-case';
import { DollDiscountService } from '../../../dolls/application/doll-discount.service';
import { DollSettingsService } from '../../../dolls/application/doll-settings.service';
import { PrismaDollSettingsRepository } from '../../../dolls/infrastructure/prisma-doll-settings.repository';
import { ORDER_STATUS } from '../../../orders/domain/constants/order-status.constants';
import { PAYMENT_METHOD } from '../../../orders/domain/constants/payment-method.constants';
import { PAYMENT_STATUS } from '../../../orders/domain/constants/payment-status.constants';
import {
  PlaceOrderUseCase,
  type PlaceOrderInput,
} from './place-order.use-case';
import { ItemUnavailableAtCheckoutError } from '../../domain/errors/checkout.errors';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';

describe('PlaceOrderUseCase + CancelOrderUseCase (integration)', () => {
  const prisma = new PrismaService();
  let storeId: string;
  let variantId: string;
  let dollVariantId: string;
  let warehouseId: string;
  let shippingMethodId: string;
  let storeContext: StoreContext;

  let carts: PrismaCartRepository;
  let placeOrder: PlaceOrderUseCase;
  let cancelOrder: CancelOrderUseCase;
  let variantStocks: PrismaVariantStockRepository;
  let dollSettings: DollSettingsService;

  /** Orders belong to an account (no guest orders) — a customer created for this suite. */
  let customerId: string;

  const validCheckoutInput = (guestToken: string): PlaceOrderInput => ({
    customerId,
    guestToken,
    customerName: 'Demo Customer',
    customerEmail: 'demo@example.com',
    customerPhone: '+9647700000000',
    shippingFullName: 'Demo Customer',
    shippingPhone: '+9647700000000',
    shippingLine1: '123 Al-Rasheed Street',
    shippingCity: 'Baghdad',
    shippingGovernorate: 'Baghdad',
    shippingCountry: 'Iraq',
    shippingMethodId,
    paymentMethod: PAYMENT_METHOD.COD,
  });

  beforeAll(async () => {
    const store = await prisma.store.create({
      data: {
        name: 'Place Order Integration Store',
        domain: `test-${randomUUID()}.local`,
      },
    });
    storeId = store.id;
    const customer = await prisma.customer.create({
      data: {
        storeId,
        email: `place-order-${randomUUID()}@example.com`,
        passwordHash: 'not-used',
        firstName: 'Demo',
        lastName: 'Customer',
        phone: '+9647700000000',
        cartToken: randomUUID(),
      },
    });
    customerId = customer.id;
    storeContext = {
      getCurrentStoreId: () => Promise.resolve(storeId),
    } as unknown as StoreContext;

    const category = await prisma.category.create({
      data: { storeId, name: 'Scrubs', slug: `scrubs-${randomUUID()}` },
    });
    const product = await prisma.product.create({
      data: {
        storeId,
        name: 'Classic V-Neck Scrub Top',
        slug: `test-product-${randomUUID()}`,
        sku: `TEST-SKU-${randomUUID()}`,
        price: '39000',
        currencyCode: 'IQD',
        categoryId: category.id,
      },
    });
    const variant = await prisma.productVariant.create({
      data: {
        storeId,
        productId: product.id,
        sku: `TEST-VARIANT-${randomUUID()}`,
      },
    });
    variantId = variant.id;

    const doll = await prisma.product.create({
      data: {
        storeId,
        name: 'ZA Doll',
        slug: `test-doll-${randomUUID()}`,
        sku: `TEST-DOLL-${randomUUID()}`,
        price: '25000',
        currencyCode: 'IQD',
        categoryId: category.id,
        placements: ['DOLL_CABINET'],
        variants: {
          create: { storeId, sku: `TEST-DOLL-VARIANT-${randomUUID()}` },
        },
      },
      select: { variants: { select: { id: true } } },
    });
    dollVariantId = doll.variants[0]!.id;

    const warehouse = await prisma.warehouse.create({
      data: {
        storeId,
        name: 'Main Warehouse',
        code: `MAIN-${randomUUID()}`,
        isDefault: true,
      },
    });
    warehouseId = warehouse.id;

    const shippingMethod = await prisma.shippingMethod.create({
      data: {
        storeId,
        name: `Standard-${randomUUID()}`,
        minDays: 3,
        maxDays: 5,
      },
    });
    shippingMethodId = shippingMethod.id;
    const shippingZone = await prisma.shippingZone.create({
      data: {
        storeId,
        name: `Central-${randomUUID()}`,
        governorates: ['Baghdad'],
      },
    });
    await prisma.shippingRate.create({
      data: {
        storeId,
        zoneId: shippingZone.id,
        methodId: shippingMethodId,
        fee: '5000',
      },
    });

    const productVariants = new PrismaProductVariantRepository(prisma);
    const products = new PrismaProductRepository(prisma);
    const warehouses = new PrismaWarehouseRepository(prisma);
    variantStocks = new PrismaVariantStockRepository(prisma);
    const reservations = new PrismaStockReservationRepository(prisma);
    const outbox = new PrismaOutboxRepository(prisma);
    const orders = new PrismaOrderRepository(prisma, outbox);
    carts = new PrismaCartRepository(prisma);
    const shipments = new PrismaShipmentRepository(prisma, outbox);
    const shippingZones = new PrismaShippingZoneRepository(prisma);
    const shippingMethods = new PrismaShippingMethodRepository(prisma);
    const shippingRates = new PrismaShippingRateRepository(prisma);
    const quoteShippingRate = new QuoteShippingRateUseCase(
      shippingZones,
      shippingRates,
      shippingMethods,
      storeContext,
    );

    dollSettings = new DollSettingsService(
      new PrismaDollSettingsRepository(prisma),
      storeContext,
    );

    const createStockReservation = new CreateStockReservationUseCase(
      reservations,
      warehouses,
      productVariants,
      storeContext,
    );
    const confirmStockReservation = new ConfirmStockReservationUseCase(
      reservations,
    );
    const releaseStockReservation = new ReleaseStockReservationUseCase(
      reservations,
    );
    const getStockReservation = new GetStockReservationUseCase(reservations);
    const processReturn = new ProcessReturnUseCase(
      variantStocks,
      warehouses,
      productVariants,
      storeContext,
    );

    placeOrder = new PlaceOrderUseCase(
      carts,
      productVariants,
      products,
      orders,
      shipments,
      createStockReservation,
      confirmStockReservation,
      releaseStockReservation,
      quoteShippingRate,
      storeContext,
      new DollDiscountService(dollSettings),
    );
    cancelOrder = new CancelOrderUseCase(
      orders,
      storeContext,
      getStockReservation,
      releaseStockReservation,
      processReturn,
    );
  });

  afterAll(async () => {
    await prisma.orderNote.deleteMany({ where: { order: { storeId } } });
    await prisma.orderStatusHistory.deleteMany({
      where: { order: { storeId } },
    });
    await prisma.orderItem.deleteMany({ where: { order: { storeId } } });
    await prisma.order.deleteMany({ where: { storeId } });
    const ofStore = { variant: { storeId } };
    await prisma.stockReservation.deleteMany({ where: ofStore });
    await prisma.stockMovement.deleteMany({ where: ofStore });
    await prisma.variantStock.deleteMany({ where: ofStore });
    await prisma.cartItem.deleteMany({ where: { cart: { storeId } } });
    await prisma.cart.deleteMany({ where: { storeId } });
    await prisma.customer.deleteMany({ where: { storeId } });
    await prisma.warehouse.deleteMany({ where: { storeId } });
    await prisma.productVariant.deleteMany({ where: { storeId } });
    await prisma.product.deleteMany({ where: { storeId } });
    await prisma.category.deleteMany({ where: { storeId } });
    await prisma.store.deleteMany({ where: { id: storeId } });
    await prisma.$disconnect();
  });

  async function receiveStock(quantity: number, of = variantId): Promise<void> {
    await variantStocks.applyMovement({
      variantId: of,
      warehouseId,
      type: STOCK_MOVEMENT_TYPE.RECEIVE,
      quantity,
      actor: { actorId: null, actorType: ActorType.SYSTEM },
    });
  }

  async function currentStock(): Promise<number> {
    const stock = await variantStocks.findByVariantAndWarehouse(
      variantId,
      warehouseId,
    );
    return stock?.quantity ?? 0;
  }

  it('places a full order end-to-end: reserves stock, snapshots pricing, auto-confirms COD, decrements real stock, clears the cart', async () => {
    await receiveStock(10);
    const guestToken = `guest-${randomUUID()}`;
    const cart = await carts.findOrCreateByToken(storeId, guestToken);
    await carts.addItem(cart.id, variantId, 2);

    const order = await placeOrder.execute(validCheckoutInput(guestToken));

    expect(order.status).toBe(ORDER_STATUS.CONFIRMED);
    expect(order.paymentStatus).toBe(PAYMENT_STATUS.AWAITING_COLLECTION);
    expect(order.items).toHaveLength(1);
    expect(order.items[0]!.quantity).toBe(2);
    expect(order.items[0]!.productNameSnapshot).toBe(
      'Classic V-Neck Scrub Top',
    );
    expect(order.subtotal).toBe(order.items[0]!.lineTotal);

    expect(await currentStock()).toBe(8);

    const clearedCart = await carts.findByToken(storeId, guestToken);
    expect(clearedCart?.items).toEqual([]);
  });

  it('stores what a doll bought with a scrub costs less, and charges the rest', async () => {
    await receiveStock(5, dollVariantId);
    await dollSettings.update({
      discount: { enabled: true, kind: 'amount', value: 5000 },
    });
    // As they come back from the database.
    expect((await dollSettings.get()).settings).toEqual(
      normalizeDollSettings({
        discount: { enabled: true, kind: 'amount', value: 5000 },
      }),
    );

    const together = `guest-${randomUUID()}`;
    const cart = await carts.findOrCreateByToken(storeId, together);
    await carts.addItem(cart.id, variantId, 1);
    await carts.addItem(cart.id, dollVariantId, 2);
    const order = await placeOrder.execute(validCheckoutInput(together));

    expect(order).toMatchObject({
      subtotal: 89000,
      discountTotal: 5000,
      shippingFee: 5000,
      total: 89000,
    });
    // Each line keeps its full price; the saving is the order's.
    expect(order.items.map((item) => item.lineTotal).sort()).toEqual([
      39000, 50000,
    ]);

    const alone = `guest-${randomUUID()}`;
    const dollOnly = await carts.findOrCreateByToken(storeId, alone);
    await carts.addItem(dollOnly.id, dollVariantId, 1);
    expect(await placeOrder.execute(validCheckoutInput(alone))).toMatchObject({
      subtotal: 25000,
      discountTotal: 0,
      total: 30000,
    });
  });

  it('cancelling a CONFIRMED (stock-committed) order restocks via a RESELLABLE return', async () => {
    const stockBefore = await currentStock();
    const guestToken = `guest-${randomUUID()}`;
    const cart = await carts.findOrCreateByToken(storeId, guestToken);
    await carts.addItem(cart.id, variantId, 1);

    const order = await placeOrder.execute(validCheckoutInput(guestToken));
    expect(order.status).toBe(ORDER_STATUS.CONFIRMED);
    expect(await currentStock()).toBe(stockBefore - 1);

    const cancelled = await cancelOrder.execute({
      orderId: order.id,
      reason: 'Customer changed mind',
      actor: { actorId: null, actorType: ActorType.SYSTEM },
    });

    expect(cancelled.status).toBe(ORDER_STATUS.CANCELLED);
    expect(cancelled.cancelReason).toBe('Customer changed mind');
    expect(await currentStock()).toBe(stockBefore);
  });

  it('proves no overselling: two simultaneous checkouts for the last unit — exactly one succeeds', async () => {
    await prisma.variantStock.updateMany({
      where: { variantId, warehouseId },
      data: { quantity: 1 },
    });
    expect(await currentStock()).toBe(1);

    const guestTokenA = `guest-race-a-${randomUUID()}`;
    const guestTokenB = `guest-race-b-${randomUUID()}`;
    const cartA = await carts.findOrCreateByToken(storeId, guestTokenA);
    const cartB = await carts.findOrCreateByToken(storeId, guestTokenB);
    await carts.addItem(cartA.id, variantId, 1);
    await carts.addItem(cartB.id, variantId, 1);

    const results = await Promise.allSettled([
      placeOrder.execute(validCheckoutInput(guestTokenA)),
      placeOrder.execute(validCheckoutInput(guestTokenB)),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(
      ItemUnavailableAtCheckoutError,
    );
    expect(await currentStock()).toBe(0);
  });
});
